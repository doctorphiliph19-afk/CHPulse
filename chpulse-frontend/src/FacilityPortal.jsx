import { useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export default function FacilityPortal() {
  const [code, setCode] = useState('')
  const [referral, setReferral] = useState(null)
  const [feedback, setFeedback] = useState({
    seenByClinician: '',
    diagnosis: '',
    treatmentGiven: '',
    followUpInstructions: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const headers = () => {
    const token = window.sessionStorage.getItem('chpulseToken')
    if (!token) throw new Error('Sign in with an authorized facility or organization account to access referral details.')
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  }

  const lookup = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setReferral(null)
    setSubmitted(false)
    try {
      const response = await fetch(`${API_BASE_URL}/referrals/code/${encodeURIComponent(code.trim())}`, {
        headers: headers(),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not find this referral.')
      setReferral(result)
    } catch (lookupError) {
      setError(lookupError.message || 'Could not look up the referral.')
    } finally {
      setLoading(false)
    }
  }

  const completeHandover = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_BASE_URL}/referrals/${referral.id}/complete`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify(feedback),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not submit the facility outcome.')
      setReferral(result)
      setSubmitted(true)
    } catch (submitError) {
      setError(submitError.message || 'Could not submit the facility outcome.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div><p className="breadcrumb">Health Services <span>/</span> Facility Desk</p><h1>Client triage &amp; counter-referral</h1></div>
      </div>
      <section className="facility-card">
        <p>Enter the referral code to review the clinical handover and record the facility outcome.</p>
        <form className="facility-lookup" onSubmit={lookup}>
          <label htmlFor="referral-code">Referral code</label>
          <div><input id="referral-code" required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="REF-0123ABCDEF012345" /><button className="primary-button" type="submit" disabled={loading}>{loading ? 'Please wait…' : 'Find referral'}</button></div>
        </form>
        {error && <p className="referral-error" role="alert">{error}</p>}
        {referral && (
          <div className="facility-result">
            <div className="facility-referral-summary">
              <h2>{referral.patient.name} · {referral.patient.age} yrs</h2>
              <p>{referral.referralCode} · {referral.category} · {referral.urgency} priority</p>
              <p>Routed department: <strong>{referral.routedDepartment || 'Not assigned'}</strong></p>
              <p>Referral date: <strong>{new Date(referral.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</strong></p>
              <p>Target facility: <strong>{referral.targetFacility}</strong></p>
              {referral.category === 'ANC' && referral.clinicalDetails?.anc && <p>ANC visit #{referral.clinicalDetails.anc.ancVisitNumber} · Gestation {referral.clinicalDetails.anc.gestationWeeks} weeks</p>}
              {referral.category === 'NUTRITION' && referral.clinicalDetails?.nutrition && <p>MUAC {referral.clinicalDetails.nutrition.muacColor} · {referral.clinicalDetails.nutrition.muacMm ?? 'Not recorded'} mm · Edema {referral.clinicalDetails.nutrition.bilateralEdema ? 'yes' : 'no'}</p>}
              {referral.category === 'URGENT' && referral.clinicalDetails?.urgent && <p>Danger signs: {referral.clinicalDetails.urgent.symptoms.join(', ')} · First aid: {referral.clinicalDetails.urgent.firstAidGiven || 'None recorded'}</p>}
            </div>
            {submitted ? (
              <p className="facility-success" role="status">Counter-referral logged. This referral is now completed.</p>
            ) : referral.status === 'Completed' ? (
              <p className="facility-success">This referral has already been completed.</p>
            ) : (
              <form className="facility-feedback" onSubmit={completeHandover}>
                <h3>Facility outcome</h3>
                <label>Attending clinician<input required maxLength={150} value={feedback.seenByClinician} onChange={(event) => setFeedback({ ...feedback, seenByClinician: event.target.value })} /></label>
                <label>Diagnosis<input required maxLength={150} value={feedback.diagnosis} onChange={(event) => setFeedback({ ...feedback, diagnosis: event.target.value })} /></label>
                <label>Treatment provided<textarea required maxLength={2000} rows="2" value={feedback.treatmentGiven} onChange={(event) => setFeedback({ ...feedback, treatmentGiven: event.target.value })} /></label>
                <label>Follow-up instructions<textarea required maxLength={2000} rows="2" value={feedback.followUpInstructions} onChange={(event) => setFeedback({ ...feedback, followUpInstructions: event.target.value })} /></label>
                <button type="submit" className="primary-button" disabled={loading}>{loading ? 'Submitting…' : 'Complete handover'}</button>
              </form>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
