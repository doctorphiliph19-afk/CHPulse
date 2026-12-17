-- CHPulse application JWTs must include app_user_id, app_org_id, app_role,
-- and app_facility custom claims. Supabase's authenticated role should not
-- receive this migration without those claims being issued by the auth layer.

create or replace function public.chpulse_jwt_text(claim text)
returns text
language sql
stable
as $$ select coalesce(auth.jwt()->>claim, '') $$;

create or replace function public.chpulse_prevent_self_role_org_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.chpulse_jwt_text('app_user_id') <> ''
     and new.id::text = public.chpulse_jwt_text('app_user_id')
     and (new.role::text <> old.role::text or new.organization_id <> old.organization_id) then
    raise exception 'Users cannot change their own role or organization';
  end if;
  return new;
end;
$$;

drop trigger if exists chpulse_prevent_self_role_org_change on public.users;
create trigger chpulse_prevent_self_role_org_change
before update on public.users
for each row execute function public.chpulse_prevent_self_role_org_change();

alter table public.users enable row level security;
alter table public.referrals enable row level security;
alter table public.follow_ups enable row level security;
alter table public.attendance enable row level security;

drop policy if exists "users organization isolation" on public.users;
create policy "users organization isolation" on public.users
for select to authenticated
using (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and (
    public.chpulse_jwt_text('app_role') = 'cha'
    or id::text = public.chpulse_jwt_text('app_user_id')
  )
);

drop policy if exists "cha manages organization users" on public.users;
create policy "cha manages organization users" on public.users
for all to authenticated
using (
  public.chpulse_jwt_text('app_role') = 'cha'
  and organization_id::text = public.chpulse_jwt_text('app_org_id')
)
with check (
  public.chpulse_jwt_text('app_role') = 'cha'
  and organization_id::text = public.chpulse_jwt_text('app_org_id')
);

drop policy if exists "referrals organization and role access" on public.referrals;
create policy "referrals organization and role access" on public.referrals
for select to authenticated
using (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and (
    public.chpulse_jwt_text('app_role') = 'cha'
    or (
      public.chpulse_jwt_text('app_role') = 'chp'
      and creator_id::text = public.chpulse_jwt_text('app_user_id')
    )
    or (
      public.chpulse_jwt_text('app_role') = 'facility_nurse'
      and target_facility = public.chpulse_jwt_text('app_facility')
    )
  )
);

drop policy if exists "chp create referrals" on public.referrals;
create policy "chp create referrals" on public.referrals
for insert to authenticated
with check (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and public.chpulse_jwt_text('app_role') = 'chp'
  and creator_id::text = public.chpulse_jwt_text('app_user_id')
);

drop policy if exists "facility nurse updates assigned referrals" on public.referrals;
create policy "facility nurse updates assigned referrals" on public.referrals
for update to authenticated
using (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and public.chpulse_jwt_text('app_role') = 'facility_nurse'
  and target_facility = public.chpulse_jwt_text('app_facility')
)
with check (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and public.chpulse_jwt_text('app_role') = 'facility_nurse'
  and target_facility = public.chpulse_jwt_text('app_facility')
);

drop policy if exists "follow ups role access" on public.follow_ups;
create policy "follow ups role access" on public.follow_ups
for all to authenticated
using (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and (
    public.chpulse_jwt_text('app_role') = 'cha'
    or (
      public.chpulse_jwt_text('app_role') = 'chp'
      and assigned_chp_id::text = public.chpulse_jwt_text('app_user_id')
    )
  )
)
with check (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and (
    public.chpulse_jwt_text('app_role') = 'cha'
    or (
      public.chpulse_jwt_text('app_role') = 'chp'
      and assigned_chp_id::text = public.chpulse_jwt_text('app_user_id')
    )
  )
);

drop policy if exists "attendance organization access" on public.attendance;
create policy "attendance organization access" on public.attendance
for all to authenticated
using (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
  and (
    public.chpulse_jwt_text('app_role') = 'cha'
    or (
      public.chpulse_jwt_text('app_role') = 'chp'
      and chp_id::text = public.chpulse_jwt_text('app_user_id')
    )
  )
)
with check (
  organization_id::text = public.chpulse_jwt_text('app_org_id')
);
