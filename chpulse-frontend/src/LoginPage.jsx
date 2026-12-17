import { useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('sign-in')
  const [name, setName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [success, setSuccess] = useState('')

  const register = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationName, name, email: identifier, password }),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Registration failed.')
      setSuccess(result.message || 'Registration received. Await approval.')
      setMode('sign-in')
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      setError(requestError.message || 'Could not register. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Sign-in failed.')
      if (!result.token || !result.user) throw new Error('The server returned an invalid sign-in response.')
      onLoginSuccess(result)
    } catch (requestError) {
      setError(requestError.message || 'Could not sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const identifierLabel = 'Email address'

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-brand-mark" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h4l3-9 4 18 3-9h4" />
          </svg>
        </div>
        <p className="auth-eyebrow">Community health operations</p>
        <h1 id="login-title">Sign in to CHPulse</h1>
        <p className="auth-intro">{mode === 'sign-in' ? 'Sign in with your work email, phone, or CHP ID.' : 'Register for approval by your organization administrator.'}</p>

        <div className="auth-portal-tabs" role="group" aria-label="Choose sign-in or registration">
          <button type="button" className={mode === 'sign-in' ? 'active' : ''} aria-pressed={mode === 'sign-in'} onClick={() => { setMode('sign-in'); setError('') }}>Sign in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setError('') }}>Register</button>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {success && <p className="auth-success" role="status">{success}</p>}

        <form className="auth-form" onSubmit={mode === 'register' ? register : signIn}>
          {mode === 'register' && <>
            <label>Organization name<input required maxLength={150} value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} placeholder="Any organization name" /></label>
            <label>Full name<input required maxLength={150} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>
          </>}
          <label>{mode === 'register' ? 'Email address' : identifierLabel}<input required type="email" maxLength={255} autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="you@example.com" /></label>
          <label>Password<input required minLength={mode === 'register' ? 8 : undefined} type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {mode === 'register' && <label>Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>}
          <button type="submit" className="primary-button" disabled={loading}>{loading ? (mode === 'register' ? 'Registering…' : 'Signing in…') : (mode === 'register' ? 'Request account' : 'Sign in')}</button>
        </form>

        <p className="auth-footer">Your account role and access are verified by CHPulse.</p>
      </section>
    </main>
  )
}
