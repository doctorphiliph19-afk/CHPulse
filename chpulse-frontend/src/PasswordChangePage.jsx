import { useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export default function PasswordChangePage({ onPasswordChanged }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const changePassword = async (event) => {
    event.preventDefault()
    setError('')
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    if (newPassword.length < 12 || newPassword.length > 128) {
      setError('Your new password must be between 12 and 128 characters.')
      return
    }

    setSaving(true)
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/auth/password-change`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Password change failed.')
      onPasswordChanged(result)
    } catch (requestError) {
      setError(requestError.message || 'Could not change your password. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="password-change-title">
        <p className="auth-eyebrow">Secure your account</p>
        <h1 id="password-change-title">Change your temporary password</h1>
        <p className="auth-intro">Choose a new password before continuing. Use at least 12 characters.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <form className="auth-form" onSubmit={changePassword}>
          <label>Temporary password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
          <label>New password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
          <label>Confirm new password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Updating…' : 'Change password'}</button>
        </form>
      </section>
    </main>
  )
}
