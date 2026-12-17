import { useCallback, useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import AttendancePage from './AttendancePage'
import DefaultersPage from './DefaultersPage'
import FacilityPortal from './FacilityPortal'
import LoginPage from './LoginPage'
import PasswordChangePage from './PasswordChangePage'
import ReferralManagementPage from './ReferralManagementPage'
import './App.css'

const navItems = [
  ['grid', 'Overview', '/overview'],
  ['users', 'Account Management', '/chp-management'],
  ['calendar', 'Attendance', '/attendance'],
  ['clipboard', 'Tasks', '/tasks'],
  ['activity', 'Referrals', '/referrals'],
  ['follow', 'Defaulters', '/defaulters'],
  ['clipboard', 'Facility Desk', '/facility'],
  ['bar-chart', 'Reports', '/reports'],
]

const pageDetails = {
  '/dashboard': {
    eyebrow: 'CHPulse',
    title: 'Dashboard',
    description: 'Your CHPulse workspace is ready.',
  },
  '/overview': {
    eyebrow: 'Workspace',
    title: 'Overview',
    description: 'Your CHPulse overview will be available here.',
  },
  '/chp-management': {
    eyebrow: 'People',
    title: 'Account Management',
    description: 'Issue verified staff accounts.',
  },
  '/attendance': {
    eyebrow: 'People',
    title: 'Attendance',
    description: 'Record and review daily CHP attendance.',
  },
  '/tasks': {
    eyebrow: 'Operations',
    title: 'Tasks',
    description: 'Task management will be available here.',
  },
  '/referrals': {
    eyebrow: 'Health Services',
    title: 'Referrals',
    description: 'Create and track electronic referrals.',
  },
  '/reports': {
    eyebrow: 'Insights',
    title: 'Reports',
    description: 'CHPulse reports will be available here.',
  },
}

function getStoredUser() {
  try {
    if (!window.sessionStorage.getItem('chpulseToken')) {
      window.sessionStorage.removeItem('chpulseUser')
      return null
    }
    const user = JSON.parse(window.sessionStorage.getItem('chpulseUser') || 'null')
    if (
      user
      && typeof user.id === 'number'
      && typeof user.name === 'string'
      && typeof user.role === 'string'
      && ['pending', 'cha', 'chp', 'facility_nurse'].includes(user.role)
    ) return user
    window.sessionStorage.removeItem('chpulseToken')
    window.sessionStorage.removeItem('chpulseUser')
    return null
  } catch {
    window.sessionStorage.removeItem('chpulseToken')
    window.sessionStorage.removeItem('chpulseUser')
    return null
  }
}

function getStoredTheme() {
  try {
    return window.localStorage.getItem('chpulseTheme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function homePathFor(user) {
  return user.role === 'facility_nurse' ? '/facility' : '/referrals'
}

function formatRole(role) {
  return role.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}

function Icon({ name, size = 18 }) {
  const paths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 11l2 2 4-4M9 17h6"/>',
    activity: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    follow: '<path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 9-9c2.5 0 4.76 1.02 6.39 2.66L21 8"/><path d="M21 3v5h-5"/>',
    'bar-chart': '<path d="M3 3v18h18M7 16v-5M12 16V8M17 16V5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-1.42 1.42-.06-.06a1.65 1.65 0 0 0-1.82-.33A1.65 1.65 0 0 0 15 19.4V21h-2v-.09A1.65 1.65 0 0 0 12 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06-1.42-1.42.06-.06A1.65 1.65 0 0 0 9.09 16 1.65 1.65 0 0 0 7.58 15H7v-2h.09A1.65 1.65 0 0 0 9.4 12a1.65 1.65 0 0 0-.33-1.82l-.06-.06 1.42-1.42.06.06A1.65 1.65 0 0 0 12 9.09a1.65 1.65 0 0 0 1-1.51V7h2v.09A1.65 1.65 0 0 0 16.91 9a1.65 1.65 0 0 0 1.82-.33l.06-.06 1.42 1.42-.06.06A1.65 1.65 0 0 0 19.82 12a1.65 1.65 0 0 0 1.51 1H21v2h-.09A1.65 1.65 0 0 0 19.4 15Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', filter: '<path d="M4 5h16M7 12h10M10 19h4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    moon: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paths[name] || '' }} />
}

function ChpManagementPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    staffNumber: '',
    role: 'chp',
    assignedFacility: '',
    identityVerified: false,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [issuedCredential, setIssuedCredential] = useState(null)
  const [accounts, setAccounts] = useState([])

  const token = window.sessionStorage.getItem('chpulseToken')
  const loadAccounts = useCallback(async () => {
    if (!token) return
    const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/chps/accounts`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (response.ok) {
      const result = await response.json()
      setAccounts(result.users || [])
    }
  }, [token])

  useEffect(() => { loadAccounts() }, [loadAccounts])

  const updateAccount = async (id, changes) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/chps/accounts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(changes),
      cache: 'no-store',
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.message || 'Account update failed.')
    await loadAccounts()
  }

  const submitCredentials = async (event) => {
    event.preventDefault()
    setError('')
    setIssuedCredential(null)
    if (!token) {
      setError('An authenticated CHA session is required to issue credentials.')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/chps/credentials`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.message || 'Credential issuance failed.')
      }
      setIssuedCredential({ ...result.user, ...result.credentials })
      setForm({
        name: '',
        email: '',
        phone: '',
        staffNumber: '',
        role: form.role,
        assignedFacility: '',
        identityVerified: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'Could not issue CHP credentials. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="breadcrumb">People <span>/</span> Account Management</p>
          <h1>Account Management</h1>
        </div>
      </div>
      <section className="credential-layout" aria-label="Staff credential issuance">
        <div className="credential-card">
          <div className="credential-card-heading">
            <div className="credential-icon"><Icon name="users" size={20} /></div>
            <div><h2>Issue staff credentials</h2><p>Create a secure first-login account for a verified CHP or facility nurse.</p></div>
          </div>
          <form className="credential-form" onSubmit={submitCredentials}>
            <label>Account type<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="chp">Community Health Promoter</option><option value="facility_nurse">Facility Nurse</option></select></label>
            <label>Full name<input required maxLength={150} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Enter the name on the verified record" /></label>
            <label>Work email<input required type="email" maxLength={255} autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@organization.org" /></label>
            <label>Phone number (optional)<input type="tel" maxLength={32} autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+254 7xx xxx xxx" /></label>
            {form.role === 'chp'
              ? <label>CHP staff number<input required maxLength={64} autoComplete="off" value={form.staffNumber} onChange={(event) => setForm({ ...form, staffNumber: event.target.value })} placeholder="Enter the unique staff number" /></label>
              : <label>Assigned facility<input required maxLength={150} value={form.assignedFacility} onChange={(event) => setForm({ ...form, assignedFacility: event.target.value })} placeholder="Enter the exact referral facility name" /></label>}
            <label className="identity-confirmation"><input required type="checkbox" checked={form.identityVerified} onChange={(event) => setForm({ ...form, identityVerified: event.target.checked })} /><span>I confirm this account holder’s identity was verified in person against official records.</span></label>
            {error && <p className="credential-error" role="alert">{error}</p>}
            <button type="submit" className="primary-button credential-submit" disabled={isSubmitting}>
              <Icon name="plus" size={17} /> {isSubmitting ? 'Issuing credentials…' : 'Issue temporary credentials'}
            </button>
          </form>
          {issuedCredential && (
            <div className="issued-credential" role="status" aria-live="polite">
              <p className="issued-eyebrow">Issued once · deliver securely</p>
              <h3>{issuedCredential.name}</h3>
              <p>{issuedCredential.email}{issuedCredential.phone ? ` · ${issuedCredential.phone}` : ''}{issuedCredential.staffNumber ? ` · ${issuedCredential.staffNumber}` : ''}{issuedCredential.assignedFacility ? ` · ${issuedCredential.assignedFacility}` : ''}</p>
              <dl><div><dt>Temporary password</dt><dd><code>{issuedCredential.temporaryPassword}</code></dd></div><div><dt>Expires</dt><dd>{new Date(issuedCredential.expiresAt).toLocaleString()}</dd></div></dl>
              <p className="issued-warning">This password is shown only in this response and will not be available again. Share it directly through an approved secure channel. The account holder must change it at first sign-in.</p>
            </div>
          )}
        </div>
        <aside className="credential-policy">
          <p className="policy-eyebrow">Credential policy</p>
          <h2>Protect the first sign-in</h2>
          <ul>
            <li>Verify the staff member’s identity before issuing an account.</li>
            <li>The system generates a cryptographically random temporary password and stores only its bcrypt hash.</li>
            <li>Temporary credentials expire after 24 hours and require a password change before any other protected action.</li>
            <li>The new password must be at least 12 characters and must differ from the temporary password.</li>
            <li>The temporary password is returned once to the authenticated issuer. Do not copy it into notes, email, chat, or logs.</li>
          </ul>
        </aside>
      </section>
      <section className="account-list" aria-label="Organization accounts">
        <h2>Organization accounts</h2>
        {accounts.map((account) => (
          <div className="account-row" key={account.id}>
            <div><strong>{account.name}</strong><span>{account.email} · {account.role} · {account.status}</span></div>
            {account.role === 'pending' && (
              <>
                <button type="button" onClick={() => updateAccount(account.id, { role: 'chp', status: 'active' }).catch((updateError) => setError(updateError.message))}>Approve as CHP</button>
                <button type="button" onClick={() => {
                  const assignedFacility = window.prompt('Assigned facility name')
                  if (assignedFacility) updateAccount(account.id, { role: 'facility_nurse', status: 'active', assignedFacility }).catch((updateError) => setError(updateError.message))
                }}>Approve as Nurse</button>
              </>
            )}
            {account.status === 'active' && account.role !== 'cha' && <button type="button" onClick={() => updateAccount(account.id, { status: 'suspended' }).catch((updateError) => setError(updateError.message))}>Suspend</button>}
            {account.status === 'suspended' && <button type="button" onClick={() => updateAccount(account.id, { status: 'active' }).catch((updateError) => setError(updateError.message))}>Activate</button>}
          </div>
        ))}
      </section>
    </div>
  )
}
function App() {
  const [user, setUser] = useState(getStoredUser)
  const location = useLocation()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState(getStoredTheme)

  const notify = useCallback((message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }, [])

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    try {
      window.localStorage.setItem('chpulseTheme', nextTheme)
    } catch {
      notify('Theme changed for this session only.')
    }
  }

  const handleLoginSuccess = useCallback(({ token, user: signedInUser }) => {
    window.sessionStorage.setItem('chpulseToken', token)
    window.sessionStorage.setItem('chpulseUser', JSON.stringify(signedInUser))
    setUser(signedInUser)
    navigate(signedInUser.mustChangePassword ? '/password-change' : homePathFor(signedInUser), { replace: true })
  }, [navigate])

  const handlePasswordChanged = useCallback(({ token, user: updatedUser }) => {
    window.sessionStorage.setItem('chpulseToken', token)
    window.sessionStorage.setItem('chpulseUser', JSON.stringify(updatedUser))
    setUser(updatedUser)
    navigate(homePathFor(updatedUser), { replace: true })
  }, [navigate])

  const handleLogout = useCallback(() => {
    window.sessionStorage.removeItem('chpulseToken')
    window.sessionStorage.removeItem('chpulseUser')
    window.sessionStorage.removeItem('chpulse_offline_referrals')
    setUser(null)
    setModal(null)
    navigate('/login', { replace: true })
  }, [navigate])

  if (!user) {
    return location.pathname === '/login'
      ? <LoginPage onLoginSuccess={handleLoginSuccess} />
      : <Navigate to="/login" replace />
  }
  if (location.pathname === '/login') return <Navigate to={homePathFor(user)} replace />
  if (user.mustChangePassword) {
    return location.pathname === '/password-change'
      ? <PasswordChangePage onPasswordChanged={handlePasswordChanged} />
      : <Navigate to="/password-change" replace />
  }
  if (location.pathname === '/password-change') return <Navigate to={homePathFor(user)} replace />
  if (user.role === 'facility_nurse' && location.pathname !== '/facility') return <Navigate to="/facility" replace />
  if (user.role !== 'facility_nurse' && location.pathname === '/facility') return <Navigate to="/referrals" replace />
  if (location.pathname === '/chp-management' && user.role !== 'cha') {
    return <Navigate to="/referrals" replace />
  }
  if (location.pathname === '/defaulters' && !['cha', 'chp'].includes(user.role)) {
    return <Navigate to="/referrals" replace />
  }
  if (location.pathname === '/attendance' && !['cha', 'chp'].includes(user.role)) {
    return <Navigate to="/referrals" replace />
  }

  const visibleNavItems = navItems.filter(([, , path]) => {
    if (user.role === 'facility_nurse') return path === '/facility'
    if (path === '/facility') return false
    if (path === '/chp-management') return user.role === 'cha'
    if (path === '/defaulters') return ['cha', 'chp'].includes(user.role)
    if (path === '/attendance') return ['cha', 'chp'].includes(user.role)
    return true
  })

  const renderPageShell = (path) => {
    const page = pageDetails[path]

    if (path === '/referrals') {
      return <ReferralManagementPage user={user} notify={notify} />
    }

    if (path === '/chp-management') {
      return <ChpManagementPage />
    }

    return (
      <div className="page">
        <div className="page-heading">
          <div>
            <p className="breadcrumb">{page.eyebrow} <span>/</span> {page.title}</p>
            <h1>{page.title}</h1>
          </div>
        </div>
        <section className="route-shell">
          <h2>{page.title}</h2>
          <p>{page.description}</p>
        </section>
      </div>
    )
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <NavLink
          className={({ isActive }) => isActive ? 'logo active' : 'logo'}
          to="/dashboard"
          end
          aria-label="CHPulse dashboard"
        >
          <span className="logo-mark"><span /></span><span>CHPulse</span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          {visibleNavItems.map(([icon, label, to]) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <Icon name={icon} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="nav-item" onClick={() => setModal('settings')}><Icon name="settings" /><span>Settings</span></button>
          <div className="profile"><div className="avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div><div className="profile-copy"><strong>{user.name}</strong><span>{formatRole(user.role)}</span></div><button type="button" className="profile-more" aria-label="Open profile menu" onClick={() => setModal('profile')}>â€¢â€¢â€¢</button></div>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div className="topbar-actions">
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
              title="Log out"
            >
              Log out
            </button>
            <button
              className="theme-toggle"
              type="button"
              aria-label={theme === 'dark' ? 'Switch to bright mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Switch to bright mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
              <span>{theme === 'dark' ? 'Bright mode' : 'Dark mode'}</span>
            </button>
            <button className="notification-button" type="button" aria-label="Notifications" onClick={() => setModal('notifications')}><Icon name="bell" size={20} /><span /></button>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={renderPageShell('/dashboard')} />
          <Route path="/overview" element={renderPageShell('/overview')} />
          <Route path="/chp-management" element={renderPageShell('/chp-management')} />
          <Route path="/attendance" element={<AttendancePage user={user} notify={notify} />} />
          <Route path="/tasks" element={renderPageShell('/tasks')} />
          <Route path="/referrals" element={renderPageShell('/referrals')} />
          <Route path="/defaulters" element={<DefaultersPage user={user} notify={notify} />} />
          <Route path="/reports" element={renderPageShell('/reports')} />
          <Route path="/facility" element={<FacilityPortal />} />
          <Route path="/follow-ups" element={<Navigate to="/defaulters" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {visibleNavItems.slice(0, 6).map(([icon, label, to]) => (
          <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'mobile-nav-item active' : 'mobile-nav-item'}>
            <Icon name={icon} size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setModal(null)}><section className="modal" role="dialog" aria-modal="true"><button type="button" className="modal-close" aria-label="Close" onClick={() => setModal(null)}>Ã—</button>
        {modal === 'notifications' && <><p className="modal-eyebrow">Updates</p><h2>Notifications</h2><p className="modal-description">No notifications yet.</p></>}
        {modal === 'profile' && <><p className="modal-eyebrow">Account</p><h2>{user.name}</h2><p className="modal-description">{formatRole(user.role)} · {user.email}</p><button type="button" className="secondary-button" onClick={handleLogout}>Sign out</button></>}
        {modal === 'settings' && <><p className="modal-eyebrow">Preferences</p><h2>Settings</h2><label className="toggle-row"><span>Email notifications</span><input type="checkbox" defaultChecked /></label><label className="toggle-row"><span>SMS reminders</span><input type="checkbox" defaultChecked /></label><button type="button" className="primary-button" onClick={() => { setModal(null); notify('Settings saved') }}>Save Settings</button></>}
      </section></div>}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

export default App
