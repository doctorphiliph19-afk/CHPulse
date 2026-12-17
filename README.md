# CHPulse

CHPulse is a full-stack application foundation with a React/Vite frontend, an
Express API, and PostgreSQL managed with Docker Compose.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- Docker Desktop (or Docker Engine) with Compose

## Local setup

1. Start PostgreSQL from the project root:

   ```powershell
   docker compose up -d
   ```

   Compose creates a persistent `postgres_data` volume. Its development
   defaults are database `chpulse`, user `chpulse`, and password
   `chpulse_dev_password`. Set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and
   optionally `DB_PORT` in a root `.env` file to override them.

2. Configure and start the backend in a separate terminal:

   ```powershell
   Copy-Item .\chpulse-backend\.env.example .\chpulse-backend\.env
   Set-Location .\chpulse-backend
   npm install
   npm run dev
   ```

   The API starts at <http://localhost:3000>. The backend `.env` values must
   match the PostgreSQL settings used by Compose.

3. Configure and start the frontend in another terminal:

   ```powershell
   Copy-Item .\chpulse-frontend\.env.example .\chpulse-frontend\.env
   Set-Location .\chpulse-frontend
   npm install
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally
   <http://localhost:5173>). The page checks the API health endpoint and shows
   whether PostgreSQL is reachable through the backend.

To stop PostgreSQL, run `docker compose down` from the project root. To also
remove its persisted local data, run `docker compose down -v`.

## API

- `GET /api/health` â€” verifies the PostgreSQL connection and returns the
  service/database status. Returns HTTP 503 when the database is unavailable.

Referral endpoints:

- `GET /api/referrals` and `POST /api/referrals` — organization-scoped referral
  listing and creation; requires an authenticated session.
- `GET /api/referrals/code/:referralCode` and
  `PATCH /api/referrals/:id/complete` — authenticated facility lookup and
  counter-referral submission. Facility nurse accounts can access referrals
  only when the referral's organization and target facility match their account.

CHP follow-up and defaulter endpoints:

- `GET /api/follow-ups` — lists organization follow-ups; CHP accounts only see
  their own assigned records, while administrators and CHAs can see the
  organization list.
- `POST /api/follow-ups` — creates a follow-up for the authenticated CHP.
  Requires `patientName`, `service`, and `dueDate` (`YYYY-MM-DD`); phone,
  household ID, last visit date, and priority are optional.
- `PATCH /api/follow-ups/:id/complete` — completes an open follow-up.

Defaulter status is computed using the organization's configured time zone:
an incomplete follow-up becomes overdue after its due date passes and remains
overdue until a CHP or supervisor marks it complete.

Attendance endpoints:

- `GET /api/attendance?date=YYYY-MM-DD` — lists attendance for a day; CHPs see
  their own records, while administrators and CHAs can review the organization.
- `POST /api/attendance/check-in` and `POST /api/attendance/check-out` — record
  a CHP's daily work session. Duplicate check-ins are rejected; a completed
  session is marked below target unless it reaches six hours.

Run `npm run db:migrate` in `chpulse-backend` before using referrals or
follow-up or attendance tracking. Optional SMS delivery uses Africa's Talking:
set `AT_API_KEY` and `AT_USERNAME`, then configure `AT_FACILITY_PHONES` as a
JSON object mapping facility names to Kenyan phone numbers. If credentials are
absent, referral creation still works and SMS is reported as disabled. SMS
messages contain the referral code and triage category, not patient names or
clinical notes.

Sign-in does not require an organization slug. CHPulse resolves the account's
organization from the email, Kenyan phone number, or CHP staff number and
password; if the same identifier and password match multiple accounts, sign-in
is rejected as ambiguous. Facility nurses sign in to the Facility Desk and are
limited to their assigned facility. Session credentials use
`sessionStorage`; temporary passwords must be changed before accessing other
features. Offline referrals are stored only when the user explicitly opts in;
the temporary queue uses the current tab's `sessionStorage` and is cleared
when the tab session ends.

## Project structure

```text
chpulse-backend/   Express API and Sequelize PostgreSQL connection
chpulse-frontend/  React application built with Vite
docker-compose.yml PostgreSQL development service
```

The Compose credentials are for local development only. Use environment
variables and managed secrets for any shared or deployed environment.

### CHP credential issuance and first login

Run pending Sequelize migrations from `chpulse-backend` before starting the API:

```powershell
npm run db:migrate
```

The API now provides:

- `POST /api/auth/login` â€” body: `{ "identifier", "password" }`; the identifier may be email, Kenyan phone, or CHP staff number. The organization is resolved from the matched account. Returns a bearer token and a safe user profile. Temporary credentials are rejected after their 24-hour expiry.
- `POST /api/auth/password-change` â€” bearer token plus `{ "currentPassword", "newPassword" }`; verifies the current temporary password, requires a different password of 12â€“128 characters, and clears the first-login requirement and returns a replacement bearer token (the temporary-login token is invalidated).
- `POST /api/chps/credentials` â€” for authenticated `admin` or `cha` users only. Body includes `{ "name", "email", "phone", "role", "staffNumber", "assignedFacility", "identityVerified": true }`. `role` is `chp` or `facility_nurse`; CHP accounts require a staff number, and facility nurses require an assigned facility name matching referral records. Returns the generated temporary password once with `Cache-Control: no-store`; it is not emailed or logged. Deliver it through an approved secure channel.

Protected API requests recheck the account and block users from all other actions until the required password change is complete. CHP and facility nurse identity verification is recorded by the authorized issuer. The account management form expects the current bearer token in `sessionStorage` as `chpulseToken`; set `VITE_API_URL` in the frontend environment when the API is hosted elsewhere.
