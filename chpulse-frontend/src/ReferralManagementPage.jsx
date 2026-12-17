import { useCallback, useEffect, useState } from 'react'
import CreateReferralModal from './CreateReferralModal'
import { getOfflineQueue, submitReferralWithOfflineSupport, syncOfflineReferrals } from './utils/offlineQueue'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

function apiErrorMessage(result, fallback) {
  return result && typeof result.message === 'string' ? result.message : fallback
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]))
}

function printReferral(referral) {
  const paper = referral.clinicalDetails?.paperForm || {}
  const printWindow = window.open('', '_blank')
  if (!printWindow) return
  printWindow.opener = null
  const field = (label, value, className = '') => `<div class="field ${escapeHtml(className)}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || '')}</strong></div>`
  printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(referral.referralCode)} - MOH 100</title><style>
    @page{size:A4 portrait;margin:10mm}body{margin:0;color:#111;font-family:Arial,sans-serif;font-size:10px}.paper{width:190mm;min-height:277mm;margin:0 auto;border:1px solid #777;padding:8mm}.heading{text-align:center;border-bottom:2px solid #222;padding-bottom:3mm}.heading h1{font-size:15px;margin:1mm}.heading h2{font-size:13px;margin:1mm}.heading p{font-size:11px;font-weight:bold;margin:1mm}.section{margin-top:3mm}.section-title{background:#ddd;border:1px solid #777;padding:1.5mm;font-weight:bold;text-align:center}.grid{display:grid;grid-template-columns:repeat(2,1fr);border-left:1px solid #777}.field{min-height:10mm;border-right:1px solid #777;border-bottom:1px solid #777;padding:1.5mm}.field span{display:block;font-size:8px;font-weight:bold}.field strong{display:block;min-height:5mm;font-weight:normal}.full{grid-column:1/-1}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:8mm}.signature{height:18mm;border-bottom:1px solid #333}.no-break{break-inside:avoid}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body><main class="paper"><header class="heading"><h1>REPUBLIC OF KENYA</h1><h2>MINISTRY OF HEALTH</h2><p>MOH 100: COMMUNITY REFERRAL FORM</p><div>Referral No: ${escapeHtml(referral.referralCode)}</div></header>
  <section class="section no-break"><div class="section-title">SECTION A: PATIENT / CLIENT DATA</div><div class="grid">
  ${field('Date', paper.referralDate || referral.createdAt?.slice(0,10))}${field('Time of referral', paper.timeOfReferral)}
  ${field('Name of patient', referral.patient.name)}${field('Sex', referral.patient.gender)}
  ${field('Age', referral.patient.age)}${field('Village', paper.village)}
  ${field('Reason(s) for Referral', paper.reasonForReferral, 'full')}${field('Main Problem(s)', paper.problemsIdentified || paper.reasonForReferral)}
  ${field('Treatment Given', paper.actionTaken)}${field('Comments', paper.counterReferralNotes)}
  </div></section>
  <section class="section no-break"><div class="section-title">CHV REFERRING THE PATIENT</div><div class="grid">
  ${field('Name of CHV', paper.referrerName)}${field('Mobile Number', paper.referrerMobile)}
  ${field('Village/Estate', paper.village)}${field('Sub Location', paper.subLocation)}
  ${field('Location', paper.location)}${field('Ward', paper.ward)}
  ${field('Name of Community Health Unit', paper.communityUnit, 'full')}
  </div></section>
  <section class="section no-break"><div class="section-title">HEALTH FACILITY RECEIVING THE PATIENT</div><div class="grid">
  ${field('Name of Health Facility', referral.targetFacility)}${field('Receiving Officer', paper.receivingOfficer)}
  ${field('Date', paper.receivingDate)}${field('Time', paper.receivingTime)}
  ${field('Name of Officer', paper.receivingStaffName)}${field('Designation', paper.receivingDesignation)}
  ${field('Action Taken', paper.receivingAction)}
  </div></section>
  <section class="section no-break"><div class="section-title">SECTION B: REFERRAL BACK TO THE COMMUNITY</div><div class="grid">
  ${field('Name of Officer', paper.feedbackOfficer)}${field('Mobile Number', paper.feedbackOfficerMobile)}
  ${field('Name of CHV', paper.referrerName)}${field('Mobile Number', paper.referrerMobile)}
  ${field('Name of Community Health Unit', paper.communityUnit)}
  ${field('Date received by receiving officer', paper.receivedByOfficerDate)}
  ${field('Action to be taken by patient', paper.counterReferralNotes, 'full')}
  </div><div class="signatures"><div><div class="signature"></div>CHV Name and Signature</div></div></section>
  </main><script>window.onload=()=>{window.print()}</script></body></html>`)
  printWindow.document.close()
}

function getInitialQueueCount() {
  try {
    return getOfflineQueue().length
  } catch {
    return 0
  }
}

function getInitialQueueError() {
  try {
    getOfflineQueue()
    return ''
  } catch (error) {
    return error.message || 'Could not read the temporary offline queue.'
  }
}

export default function ReferralManagementPage({ user, notify }) {
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [queueError, setQueueError] = useState(getInitialQueueError)
  const [modalOpen, setModalOpen] = useState(false)
  const [pendingSyncCount, setPendingSyncCount] = useState(getInitialQueueCount)
  const [selectedReferral, setSelectedReferral] = useState(null)
  const [editingReferral, setEditingReferral] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')

  const loadReferrals = useCallback(async () => {
    const token = window.sessionStorage.getItem('chpulseToken')
    if (!token) {
      setError('Sign in to view and manage referrals.')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${API_BASE_URL}/referrals`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(apiErrorMessage(result, 'Could not load referrals.'))
      setReferrals(result)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Could not load referrals. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  const syncQueue = useCallback(async () => {
    const token = window.sessionStorage.getItem('chpulseToken')
    try {
      const result = await syncOfflineReferrals(token)
      setQueueError(result.failures.length > 0
        ? `Could not sync ${result.failures.length} referral(s): ${result.failures[0]}`
        : '')
      setPendingSyncCount(result.remaining)
      if (result.synced > 0) {
        notify(`Synced ${result.synced} offline referral${result.synced === 1 ? '' : 's'}.`)
        await loadReferrals()
      }
    } catch (syncError) {
      setQueueError(syncError.message || 'Could not sync offline referrals.')
      setPendingSyncCount(0)
    }
  }, [loadReferrals, notify])

  useEffect(() => {
    const handleOnline = () => syncQueue()
    window.addEventListener('online', handleOnline)
    const loadTimer = window.setTimeout(() => loadReferrals(), 0)
    const syncTimer = navigator.onLine ? window.setTimeout(() => syncQueue(), 0) : null
    return () => {
      window.clearTimeout(loadTimer)
      if (syncTimer !== null) window.clearTimeout(syncTimer)
      window.removeEventListener('online', handleOnline)
    }
  }, [loadReferrals, syncQueue])

  const createReferral = async (payload, allowOffline) => {
    setSaving(true)
    setError('')
    try {
      const result = await submitReferralWithOfflineSupport(payload, {
        token: window.sessionStorage.getItem('chpulseToken'),
        allowOffline,
      })
      if (result.offline) {
        setPendingSyncCount(getOfflineQueue().length)
        setQueueError('')
        notify('Referral saved temporarily in this tab. It will sync when you are online.')
      } else {
        setReferrals((current) => [
          result.data.referral,
          ...current.filter((item) => item.id !== result.data.referral.id),
        ])
        const smsStatus = result.data.sms?.status
        notify(smsStatus === 'sent'
          ? `Referral ${result.data.referral.referralCode} submitted and routed to ${result.data.referral.routedDepartment}; CHP and facility notifications sent.`
          : smsStatus === 'dispatching'
            ? `Referral ${result.data.referral.referralCode} submitted and routed to ${result.data.referral.routedDepartment}; CHP/facility notifications dispatching.`
          : smsStatus === 'partial'
            ? `Referral ${result.data.referral.referralCode} routed to ${result.data.referral.routedDepartment}; some notifications failed.`
            : `Referral ${result.data.referral.referralCode} submitted and routed to ${result.data.referral.routedDepartment}${smsStatus === 'disabled' ? '; SMS is not configured.' : '.'}`)
      }
      setModalOpen(false)
      setEditingReferral(null)
    } catch (submitError) {
      setError(submitError.message || 'Could not create referral. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const updateReferral = async (payload) => {
    if (!editingReferral) return
    setSaving(true)
    setError('')
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/referrals/${editingReferral.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(apiErrorMessage(result, 'Could not update referral.'))
      setReferrals((current) => current.map((item) => item.id === result.referral.id ? result.referral : item))
      setEditingReferral(null)
      setSelectedReferral(null)
      notify(`Referral ${result.referral.referralCode} updated.`)
    } catch (updateError) {
      setError(updateError.message || 'Could not update referral.')
    } finally {
      setSaving(false)
    }
  }

  const deleteReferral = async (referral) => {
    if (!window.confirm(`Delete pending referral ${referral.referralCode}?`)) return
    setError('')
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/referrals/${referral.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (!response.ok) {
        const result = await response.json()
        throw new Error(apiErrorMessage(result, 'Could not delete referral.'))
      }
      setReferrals((current) => current.filter((item) => item.id !== referral.id))
      setSelectedReferral(null)
      notify(`Referral ${referral.referralCode} deleted.`)
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete referral.')
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="breadcrumb">Health Services <span>/</span> Referrals</p>
          <h1>Referrals</h1>
        </div>
        <button type="button" className="primary-button" onClick={() => { setError(''); setModalOpen(true) }}>
          <span aria-hidden="true">＋</span> Create MOH 100 Referral
        </button>
      </div>
      {pendingSyncCount > 0 && (
        <div className="referral-sync-banner" role="status">
          <span>{pendingSyncCount} referral{pendingSyncCount === 1 ? '' : 's'} waiting to sync from this tab.</span>
          <button type="button" onClick={syncQueue} disabled={!navigator.onLine}>Sync now</button>
        </div>
      )}
      {error && <p className="referral-page-error" role="alert">{error}</p>}
      {queueError && <p className="referral-page-error" role="alert">{queueError}</p>}
      <section className="referrals-panel">
        <div className="referrals-panel-heading">
          <div>
            <h2>Recent referrals</h2>
            <p>Organization referrals, including facility handover status.</p>
          </div>
          <span className="referral-count">{referrals.length} referrals</span>
        </div>
        <div className="moh-status-filters" role="group" aria-label="Referral status filters">
          {['All', 'Draft', 'Submitted', 'Pending', 'Received', 'Under Treatment', 'Referred Back to Community', 'Completed'].map((status) => (
            <button type="button" key={status} className={statusFilter === status ? 'active' : ''} onClick={() => setStatusFilter(status)}>{status}</button>
          ))}
        </div>
        {loading ? (
          <div className="referrals-empty" role="status">Loading referrals…</div>
        ) : referrals.length === 0 ? (
          <div className="referrals-empty">
            <div className="referrals-empty-icon"><span aria-hidden="true">↗</span></div>
            <h3>No referrals yet</h3>
            <p>Create a referral to connect a client with a facility and follow the counter-referral.</p>
            <button type="button" className="secondary-button" onClick={() => setModalOpen(true)}>Create first referral</button>
          </div>
        ) : (
          <div className="referrals-list">
            {referrals.filter((referral) => statusFilter === 'All' || referral.status === statusFilter).map((referral) => (
              <article
                className="referral-row"
                key={referral.id}
                role="button"
                tabIndex={0}
                aria-label={`View referral ${referral.referralCode} for ${referral.patient.name}`}
                onClick={() => setSelectedReferral(referral)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventEvent?.()
                    event.preventDefault()
                    setSelectedReferral(referral)
                  }
                }}
              >
                <div className="referral-client">
                  <div className="patient-avatar">{referral.patient.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div>
                  <div>
                    <strong>{referral.patient.name}</strong>
                    <span>{referral.referralCode} · {referral.patient.age} yrs</span>
                    <span>Issued {new Date(referral.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
                <div><span className="referral-meta-label">Category</span><strong>{referral.category}</strong></div>
                <div><span className="referral-meta-label">Facility</span><strong>{referral.targetFacility}</strong></div>
                <div><span className="referral-meta-label">Status</span><strong>{referral.status}</strong></div>
                <span className={`referral-priority ${referral.urgency.toLowerCase()}`}>{referral.urgency}</span>
              </article>
            ))}
          </div>
        )}
      </section>
      {modalOpen && (
        <CreateReferralModal
          onClose={() => setModalOpen(false)}
          onSubmit={createReferral}
          saving={saving}
          error={error}
        />
      )}
      {editingReferral && (
        <CreateReferralModal
          initialReferral={editingReferral}
          onClose={() => setEditingReferral(null)}
          onSubmit={updateReferral}
          saving={saving}
          error={error}
        />
      )}
      {selectedReferral && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedReferral(null)}>
          <section className="modal referral-detail-modal" role="dialog" aria-modal="true" aria-labelledby="referral-detail-title">
            <button type="button" className="modal-close" aria-label="Close referral details" onClick={() => setSelectedReferral(null)}>×</button>
            <p className="modal-eyebrow">Referral details</p>
            <h2 id="referral-detail-title">{selectedReferral.referralCode}</h2>
            <p className="modal-description">{selectedReferral.patient.name} · {selectedReferral.patient.age} years · {selectedReferral.patient.gender}</p>
            <dl className="referral-detail-grid">
              <div><dt>Status</dt><dd>{selectedReferral.status}</dd></div>
              <div><dt>Category</dt><dd>{selectedReferral.category}</dd></div>
              <div><dt>Routed department</dt><dd>{selectedReferral.routedDepartment || 'Not assigned'}</dd></div>
              <div><dt>Target facility</dt><dd>{selectedReferral.targetFacility}</dd></div>
              <div><dt>Priority</dt><dd>{selectedReferral.urgency}</dd></div>
              <div><dt>Issued</dt><dd>{new Date(selectedReferral.createdAt).toLocaleString()}</dd></div>
              {selectedReferral.patient.phone && <div><dt>Phone</dt><dd>{selectedReferral.patient.phone}</dd></div>}
              {selectedReferral.patient.householdId && <div><dt>Household ID</dt><dd>{selectedReferral.patient.householdId}</dd></div>}
            </dl>
            {selectedReferral.clinicalDetails && Object.keys(selectedReferral.clinicalDetails).length > 0 && (
              <div className="referral-detail-clinical">
                <h3>Clinical details</h3>
                <pre>{JSON.stringify(selectedReferral.clinicalDetails, null, 2)}</pre>
              </div>
            )}
            {selectedReferral.facilityFeedback && (
              <div className="referral-detail-clinical">
                <h3>Facility feedback</h3>
                <pre>{JSON.stringify(selectedReferral.facilityFeedback, null, 2)}</pre>
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => printReferral(selectedReferral)}>Print / Download PDF</button>
              {user?.role === 'chp' && selectedReferral.status === 'Pending' && (
                <>
                  <button type="button" className="secondary-button" onClick={() => { setEditingReferral(selectedReferral); setSelectedReferral(null); setModalOpen(false) }}>Edit</button>
                  <button type="button" className="secondary-button referral-delete-button" onClick={() => deleteReferral(selectedReferral)}>Delete</button>
                </>
              )}
              <button type="button" className="secondary-button" onClick={() => setSelectedReferral(null)}>Close</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
