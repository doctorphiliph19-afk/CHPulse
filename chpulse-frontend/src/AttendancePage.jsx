import { useCallback, useEffect, useMemo, useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

function formatTime(value, timezone) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatDuration(minutes) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

export default function AttendancePage({ user, notify }) {
  const [attendanceDate, setAttendanceDate] = useState('')
  const [today, setToday] = useState('')
  const [timezone, setTimezone] = useState('Africa/Nairobi')
  const [records, setRecords] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [activeSummary, setActiveSummary] = useState('all')
  const isSupervisor = user.role === 'cha'
  const ownRecord = records.find((record) => record.chp?.id === user.id) || records[0]
  const isToday = attendanceDate !== '' && attendanceDate === today

  const loadAttendance = useCallback(async (date) => {
    const token = window.sessionStorage.getItem('chpulseToken')
    if (!token) {
      setError('Sign in to view attendance.')
      setLoading(false)
      return
    }

    try {
      const query = date ? `?date=${encodeURIComponent(date)}` : ''
      const response = await fetch(`${API_BASE_URL}/attendance${query}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not load attendance.')
      setAttendanceDate(result.date)
      setToday(result.today)
      setTimezone(result.timezone)
      setRecords(result.records)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Could not load attendance.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => loadAttendance(), 0)
    return () => window.clearTimeout(initialLoad)
  }, [loadAttendance])

  useEffect(() => {
    if (!attendanceDate) return undefined
    const refresh = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadAttendance(attendanceDate)
    }, 60000)
    return () => window.clearInterval(refresh)
  }, [attendanceDate, loadAttendance])

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase()
    return records.filter((record) => {
      const matchesSummary =
        activeSummary === 'all'
        || (activeSummary === 'targetMet' && record.targetMet)
        || (activeSummary === 'belowTarget' && record.checkedOutAt && !record.targetMet)
        || (activeSummary === 'working' && !record.checkedOutAt)
      const matchesSearch = !query
        || `${record.chp?.name || ''} ${record.chp?.staffNumber || ''}`.toLowerCase().includes(query)
      return matchesSummary && matchesSearch
    })
  }, [activeSummary, records, search])

  const totals = useMemo(() => ({
    recorded: records.length,
    targetMet: records.filter((record) => record.targetMet).length,
    belowTarget: records.filter((record) => record.checkedOutAt && !record.targetMet).length,
    working: records.filter((record) => !record.checkedOutAt).length,
  }), [records])

  const handleAttendance = async (action) => {
    setSaving(true)
    setError('')
    try {
      const token = window.sessionStorage.getItem('chpulseToken')
      const response = await fetch(`${API_BASE_URL}/attendance/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || `Could not check ${action === 'check-in' ? 'in' : 'out'}.`)
      setRecords((current) => [
        ...current.filter((record) => record.id !== result.id),
        result,
      ])
      notify(action === 'check-in' ? 'You are checked in.' : 'You are checked out.')
    } catch (requestError) {
      setError(requestError.message || 'Could not update attendance.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page attendance-page">
      <div className="page-heading attendance-page-heading">
        <div>
          <p className="breadcrumb">People <span>/</span> Attendance</p>
          <h1>CHP attendance</h1>
          <p className="attendance-intro">Record daily check-in and check-out. A complete day requires at least 6 hours.</p>
        </div>
        <label className="attendance-date">
          <span>Attendance date</span>
          <input type="date" value={attendanceDate} max={today || undefined} onChange={(event) => {
            setAttendanceDate(event.target.value)
            loadAttendance(event.target.value)
          }} />
        </label>
      </div>

      <section className="attendance-stats" aria-label="Attendance summary">
        <button type="button" className={`stat-card ${activeSummary === 'all' ? 'active' : ''}`} aria-pressed={activeSummary === 'all'} onClick={() => setActiveSummary('all')}>
          <div className="stat-icon blue">R</div><div><span>Records</span><strong>{totals.recorded}</strong></div>
        </button>
        <button type="button" className={`stat-card ${activeSummary === 'targetMet' ? 'active' : ''}`} aria-pressed={activeSummary === 'targetMet'} onClick={() => setActiveSummary('targetMet')}>
          <div className="stat-icon green">6</div><div><span>6-hour target met</span><strong>{totals.targetMet}</strong></div>
        </button>
        <button type="button" className={`stat-card ${activeSummary === 'belowTarget' ? 'active' : ''}`} aria-pressed={activeSummary === 'belowTarget'} onClick={() => setActiveSummary('belowTarget')}>
          <div className="stat-icon amber">!</div><div><span>Below target</span><strong>{totals.belowTarget}</strong></div>
        </button>
        <button type="button" className={`stat-card ${activeSummary === 'working' ? 'active' : ''}`} aria-pressed={activeSummary === 'working'} onClick={() => setActiveSummary('working')}>
          <div className="stat-icon purple">W</div><div><span>Currently working</span><strong>{totals.working}</strong></div>
        </button>
      </section>

      {!isSupervisor && isToday && (
        <section className="attendance-check-card" aria-labelledby="attendance-check-title">
          <div>
            <p className="attendance-kicker">Today's attendance</p>
            <h2 id="attendance-check-title">{ownRecord ? 'Your workday is in progress' : 'Start your workday'}</h2>
            <p>
              {ownRecord
                ? `Checked in at ${formatTime(ownRecord.checkedInAt, timezone)} · ${formatDuration(ownRecord.durationMinutes)} recorded`
                : 'Check in when you begin work. Check out when your workday is complete.'}
            </p>
          </div>
          {!ownRecord ? (
            <button type="button" className="primary-button" disabled={saving || loading} onClick={() => handleAttendance('check-in')}>
              {saving ? 'Checking in…' : 'Check in'}
            </button>
          ) : !ownRecord.checkedOutAt ? (
            <button type="button" className="primary-button" disabled={saving} onClick={() => handleAttendance('check-out')}>
              {saving ? 'Checking out…' : 'Check out'}
            </button>
          ) : (
            <span className={`attendance-status ${ownRecord.targetMet ? 'complete' : 'short'}`}>
              {ownRecord.targetMet ? '6-hour target met' : 'Below 6-hour target'}
            </span>
          )}
        </section>
      )}

      {error && <p className="referral-page-error" role="alert">{error}</p>}

      <section className="referrals-panel attendance-records">
        <div className="referrals-panel-heading">
          <div>
            <h2>{isSupervisor ? 'Team attendance' : 'Your attendance'}</h2>
            <p>{isSupervisor ? `Organization records for ${attendanceDate || 'today'}.` : `Your check-in records for ${attendanceDate || 'today'}.`}</p>
          </div>
          {isSupervisor && (
            <label className="defaulter-search">
              <span className="sr-only">Search CHP attendance</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search CHP or staff ID..." />
            </label>
          )}
        </div>

        {loading ? (
          <div className="referrals-empty" role="status">Loading attendance…</div>
        ) : visibleRecords.length === 0 ? (
          <div className="referrals-empty">
            <h3>No attendance records</h3>
            <p>{isToday && !isSupervisor ? 'Check in to create your attendance record for today.' : 'No CHP check-ins were recorded for this date.'}</p>
          </div>
        ) : (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead><tr><th>CHP</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Daily target</th></tr></thead>
              <tbody>
                {visibleRecords.map((record) => (
                  <tr key={record.id}>
                    <td><strong>{record.chp?.name || 'Unknown CHP'}</strong><span>{record.chp?.staffNumber || 'No staff ID'}</span></td>
                    <td>{formatTime(record.checkedInAt, timezone)}</td>
                    <td>{formatTime(record.checkedOutAt, timezone)}</td>
                    <td>{formatDuration(record.durationMinutes)}</td>
                    <td><span className={`attendance-status ${record.targetMet ? 'complete' : record.checkedOutAt ? 'short' : 'working'}`}>
                      {record.targetMet ? 'Met' : record.checkedOutAt ? 'Below 6 hours' : 'In progress'}
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
