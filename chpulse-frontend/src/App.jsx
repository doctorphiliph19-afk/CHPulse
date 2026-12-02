import { useEffect, useReducer } from 'react'
import './App.css'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

function healthReducer(_health, action) {
  switch (action.type) {
    case 'checking':
      return { status: 'loading' }
    case 'connected':
      return { status: 'connected', database: action.database }
    case 'unavailable':
      return { status: 'unavailable' }
    default:
      return _health
  }
}

function App() {
  const [health, dispatchHealth] = useReducer(healthReducer, { status: 'loading' })

  async function checkHealth(signal) {
    try {
      const response = await fetch(`${apiUrl}/health`, { signal })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.database || `HTTP ${response.status}`)
      }

      dispatchHealth({ type: 'connected', database: result.database })
    } catch (error) {
      if (error.name !== 'AbortError') {
        dispatchHealth({ type: 'unavailable' })
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void checkHealth(controller.signal)
    return () => controller.abort()
  }, [])

  return (
    <main className="dashboard">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="CHPulse home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CHPulse</span>
        </a>
        <span className="environment-label">DEVELOPMENT</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">YOUR PROJECT STARTS HERE</p>
        <h1>A healthier pulse<br />for your workflow.</h1>
        <p className="intro">
          Your CHPulse foundation is ready. The frontend is talking to the
          backend, with PostgreSQL keeping everything connected.
        </p>
      </section>

      <section className="status-card" aria-live="polite">
        <div className={`status-icon ${health.status}`} aria-hidden="true">
          {health.status === 'connected' ? '✓' : health.status === 'loading' ? '…' : '!'}
        </div>
        <div className="status-copy">
          <p className="eyebrow">SYSTEM STATUS</p>
          <h2>
            {health.status === 'connected'
              ? 'All systems connected'
              : health.status === 'loading'
                ? 'Checking your connection'
                : 'Backend unavailable'}
          </h2>
          <p>
            {health.status === 'connected'
              ? `API and PostgreSQL are online at ${apiUrl}.`
              : health.status === 'loading'
                ? 'Contacting the CHPulse API and database…'
                : 'Start PostgreSQL and the backend, then check again.'}
          </p>
        </div>
        <button
          className="refresh-button"
          type="button"
          onClick={() => {
            dispatchHealth({ type: 'checking' })
            void checkHealth()
          }}
          disabled={health.status === 'loading'}
        >
          Check again
        </button>
      </section>

      <footer>
        <span>CHPulse foundation</span>
        <span>React · Express · PostgreSQL</span>
      </footer>
    </main>
  )
}

export default App
