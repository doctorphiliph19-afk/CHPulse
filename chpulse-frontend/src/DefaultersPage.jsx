import { useCallback, useEffect, useMemo, useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
const filters = ['Defaulters', 'Due Today', 'Scheduled', 'Completed', 'All']

function getDateOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value) {
  if (!value) return 'Not recorded'
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day))
}

function emptyForm() {
  return {
    patientName: '',
    patientPhone: '',
    householdId: '',
    service: '',
    category: 'ANC',
    dueDate: getDateOffset(7),
    lastVisitDate: '',
    priority: 'Medium',
  }
}

export default function DefaultersPage({ user, notify }) {
  const [followUps, setFollowUps] = useState([])
  const [activeFilter, setActiveFilter] = useState('Defaulters')
  const [activeProgram, setActiveProgram] = useState('ANC')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')

  const loadFollowUps = useCallback(async () => {
    const token = window.sessionStorage.getItem('chpulseToken')
    if (!token) {
      setError('Sign in to view CHP follow-ups.')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${API_BASE_URL}/follow-ups`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not load follow-ups.')
      setFollowUps(result)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Could not load follow-ups.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => loadFollowUps(), 0)
    const refresh = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadFollowUps()
    }, 300000)
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(refresh)
    }
  }, [loadFollowUps])

  const counts = useMemo(() => ({
    Defaulters: followUps.filter((item) => item.status === 'Overdue').length,
    ANC: followUps.filter((item) => item.status === 'Overdue' && (item.category || 'OTHER') === 'ANC').length,
    EPI: followUps.filter((item) => item.status === 'Overdue' && (item.category || 'OTHER') === 'EPI').length,
    'Due Today': followUps.filter((item) => item.status === 'Due Today').length,
    Scheduled: followUps.filter((item) => item.status === 'Scheduled').length,
    Completed: followUps.filter((item) => item.status === 'Completed').length,
  }), [followUps])

  const visibleFollowUps = useMemo(() => {
    const query = search.trim().toLowerCase()
    return followUps.filter((item) => {
      const matchesFilter = activeFilter === 'All'
        || (activeFilter === 'Defaulters' ? item.status === 'Overdue' : item.status === activeFilter)
      const matchesProgram = activeProgram === 'All'
        || (item.category || 'OTHER') === activeProgram
      const matchesSearch = !query
        || `${item.patientName} ${item.patientPhone || ''} ${item.householdId || ''} ${item.service} ${item.assignedChp?.name || ''}`.toLowerCase().includes(query)
      return matchesFilter && matchesProgram && matchesSearch
    })
  }, [activeFilter, activeProgram, followUps, search])

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  const createFollowUp = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/follow-ups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          patientName: form.patientName.trim(),
          patientPhone: form.patientPhone.trim() || null,
          householdId: form.householdId.trim() || null,
          service: form.service.trim(),
          lastVisitDate: form.lastVisitDate || null,
        }),
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not save this follow-up.')
      setFollowUps((current) => [...current, result].sort((a, b) => a.dueDate.localeCompare(b.dueDate)))
      setForm(emptyForm())
      setFormOpen(false)
      setActiveFilter(result.status === 'Overdue' ? 'Defaulters' : 'All')
      notify('Follow-up saved. Its defaulter status updates automatically after the due date.')
    } catch (requestError) {
      setError(requestError.message || 'Could not save this follow-up.')
    } finally {
      setSaving(false)
    }
  }

  const markComplete = async (followUp) => {
    setUpdatingId(followUp.id)
    setError('')
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/follow-ups/${followUp.id}/complete`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not complete this follow-up.')
      setFollowUps((current) => current.map((item) => item.id === result.id ? result : item))
      notify(`${followUp.patientName}'s follow-up marked complete.`)
    } catch (requestError) {
      setError(requestError.message || 'Could not complete this follow-up.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="page defaulters-page">
      <div className="page-heading">
        <div>
          <p className="breadcrumb">Health Services <span>/</span> CHP tracking</p>
          <h1>Defaulter tracking</h1>
          <p className="defaulters-intro">Clients become defaulters automatically when their follow-up due date passes without completion.</p>
        </div>
        {user.role === 'chp' && (
          <button type="button" className="primary-button" onClick={() => { setError(''); setFormOpen((open) => !open) }}>
            {formOpen ? 'Cancel' : 'Add follow-up'}
          </button>
        )}
      </div>

      <section className="defaulter-stats" aria-label="Follow-up totals">
        <button type="button" className="stat-card" onClick={() => setActiveFilter('Defaulters')}>
          <div className="stat-icon amber">!</div><div><span>Defaulters</span><strong>{counts.Defaulters}</strong></div>
        </button>
        <button type="button" className="stat-card" onClick={() => { setActiveProgram('ANC'); setActiveFilter('Defaulters') }}>
          <div className="stat-icon blue">A</div><div><span>ANC defaulters</span><strong>{counts.ANC}</strong></div>
        </button>
        <button type="button" className="stat-card" onClick={() => { setActiveProgram('EPI'); setActiveFilter('Defaulters') }}>
          <div className="stat-icon green">E</div><div><span>EPI defaulters</span><strong>{counts.EPI}</strong></div>
        </button>
        <button type="button" className="stat-card" onClick={() => setActiveFilter('Completed')}>
          <div className="stat-icon purple">C</div><div><span>Completed</span><strong>{counts.Completed}</strong></div>
        </button>
      </section>

      {formOpen && user.role === 'chp' && (
        <section className="defaulter-form-card" aria-labelledby="new-follow-up-title">
          <h2 id="new-follow-up-title">Add a client follow-up</h2>
          <form className="defaulter-form" onSubmit={createFollowUp}>
            <label>Client name<input required maxLength={150} value={form.patientName} onChange={(event) => updateForm('patientName', event.target.value)} /></label>
            <label>Phone number (optional)<input type="tel" maxLength={32} value={form.patientPhone} onChange={(event) => updateForm('patientPhone', event.target.value)} /></label>
            <label>Household ID (optional)<input maxLength={100} value={form.householdId} onChange={(event) => updateForm('householdId', event.target.value)} /></label>
            <label>Program<select value={form.category} onChange={(event) => updateForm('category', event.target.value)}><option value="ANC">ANC</option><option value="EPI">EPI</option><option value="OTHER">Other</option></select></label>
            <label>Service<input required maxLength={100} value={form.service} onChange={(event) => updateForm('service', event.target.value)} placeholder={form.category === 'ANC' ? 'ANC follow-up' : form.category === 'EPI' ? 'Immunization / EPI' : 'Service'} /></label>
            <label>Follow-up due date<input required type="date" value={form.dueDate} onChange={(event) => updateForm('dueDate', event.target.value)} /></label>
            <label>Last visit date (optional)<input type="date" value={form.lastVisitDate} onChange={(event) => updateForm('lastVisitDate', event.target.value)} /></label>
            <label>Priority<select value={form.priority} onChange={(event) => updateForm('priority', event.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label>
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save follow-up'}</button>
          </form>
        </section>
      )}

      {error && <p className="referral-page-error" role="alert">{error}</p>}

      <section className="referrals-panel defaulter-list-panel">
        <div className="referrals-panel-heading">
          <div>
            <h2>{activeFilter === 'Defaulters' ? 'Current defaulters' : `${activeFilter} follow-ups`}</h2>
            <p>CHPs see their assigned clients; supervisors see organization records.</p>
          </div>
          <label className="defaulter-search">
            <span className="sr-only">Search follow-ups</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, household, service…" />
          </label>
        </div>
        <div className="defaulter-filters" role="group" aria-label="Filter follow-ups">
          {['ANC', 'EPI', 'All'].map((program) => (
            <button type="button" key={program} className={activeProgram === program ? 'active' : ''} onClick={() => setActiveProgram(program)}>
              {program === 'All' ? 'All programs' : `${program} defaulters`}
            </button>
          ))}
        </div>
        <div className="defaulter-filters" role="group" aria-label="Filter follow-up status">
          {filters.map((filter) => (
            <button type="button" key={filter} className={activeFilter === filter ? 'active' : ''} onClick={() => setActiveFilter(filter)}>
              {filter}{filter === 'Defaulters' ? ` (${counts.Defaulters})` : ''}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="referrals-empty" role="status">Loading follow-ups…</div>
        ) : visibleFollowUps.length === 0 ? (
          <div className="referrals-empty">
            <div className="referrals-empty-icon"><span aria-hidden="true">✓</span></div>
            <h3>{activeFilter === 'Defaulters' ? 'No current defaulters' : 'No follow-ups found'}</h3>
            <p>{activeFilter === 'Defaulters' ? 'Clients appear here automatically once their due date has passed and their follow-up is still open.' : 'Try another filter or search term.'}</p>
          </div>
        ) : (
          <div className="defaulter-list">
            {visibleFollowUps.map((followUp) => (
              <article className={`defaulter-row ${followUp.status === 'Overdue' ? 'overdue' : ''}`} key={followUp.id}>
                <div className="defaulter-row-heading">
                  <div>
                    <h3>{followUp.patientName}</h3>
                    <span>{followUp.householdId || followUp.patientPhone || 'No household ID or phone recorded'}</span>
                  </div>
                  <span className={`follow-up-status ${followUp.status.toLowerCase().replace(' ', '-')}`}>
                    {followUp.status === 'Overdue' ? `${followUp.daysOverdue} day${followUp.daysOverdue === 1 ? '' : 's'} overdue` : followUp.status}
                  </span>
                </div>
                <div className="defaulter-details">
                  <div><span>Program</span><strong>{followUp.category || 'OTHER'}</strong></div>
                  <div><span>Service</span><strong>{followUp.service}</strong></div>
                  <div><span>Due date</span><strong>{formatDate(followUp.dueDate)}</strong></div>
                  <div><span>Last visit</span><strong>{formatDate(followUp.lastVisitDate)}</strong></div>
                  <div><span>Priority</span><strong>{followUp.priority}</strong></div>
                  <div><span>Assigned CHP</span><strong>{followUp.assignedChp?.name || 'Unknown'}</strong></div>
                </div>
                {followUp.status !== 'Completed' && (
                  <button type="button" className="secondary-button defaulter-complete" disabled={updatingId === followUp.id} onClick={() => markComplete(followUp)}>
                    {updatingId === followUp.id ? 'Updating…' : 'Mark follow-up complete'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
