import { useEffect, useState } from 'react'

const formatDate = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}
const statusLabel = (status) => String(status).toLowerCase().replace(/^./, (letter) => letter.toUpperCase())

export function CompanyExtras({ companyId }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/companies/${companyId}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error(); return response.json() })
      .then(setData).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [companyId])
  if (error) return <p role="alert">Additional company information is unavailable.</p>
  if (!data || data.company_id !== companyId) return <p role="status">Loading company information…</p>
  return (
    <div className="feature-grid">
      <section className="feature-panel">
        <h2>Office locations</h2>
        {data.locations.length ? <ul>{data.locations.map((loc, i) => <li key={i}>{[loc.city, loc.state, loc.country].filter(Boolean).join(', ')}</li>)}</ul> : <p>No offices listed.</p>}
      </section>
      <section className="feature-panel">
        <h2>Open roles by type</h2>
        {data.jobTypes.length ? <ul>{data.jobTypes.map((item) => <li key={item.job_type}>{item.job_type} · {item.count}</li>)}</ul> : <p>No open roles.</p>}
      </section>
    </div>
  )
}

export function ApplicationTimeline({ applicationId, api }) {
  const [open, setOpen] = useState(false)
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function toggle() {
    if (open) { setOpen(false); return }
    setOpen(true)
    setLoading(true)
    setError('')
    try { setEvents(await api(`/api/applications/${applicationId}/timeline`)) }
    catch (err) { setError(err.message || 'Could not load timeline') }
    finally { setLoading(false) }
  }
  return (
    <div className="timeline-block">
      <button type="button" className="secondary-button" aria-expanded={open} onClick={toggle}>
        {open ? 'Hide timeline' : 'View timeline'}
      </button>
      {open && <div aria-live="polite">
        {loading && <p>Loading timeline…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && events && <ol className="status-timeline">
          {events.map((event, index) => <li key={index}><strong>{statusLabel(event.status)}</strong><span>{formatDate(event.at)}</span></li>)}
        </ol>}
      </div>}
    </div>
  )
}

export function RecruiterDashboard({ api, onPipeline }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    api('/api/recruiter/dashboard').then((result) => { if (active) setData(result) })
      .catch((err) => { if (active) setError(err.message || 'Could not load dashboard') })
    return () => { active = false }
  }, [api, attempt])
  if (error) return <section className="workspace"><h1>Recruiter dashboard</h1><p role="alert">{error}</p>
    <button className="secondary-button" onClick={() => { setError(''); setAttempt((n) => n + 1) }}>Retry</button></section>
  if (!data) return <section className="workspace" role="status">Loading recruiter dashboard…</section>
  const total = data.statuses.reduce((sum, row) => sum + Number(row.count), 0)
  const open = data.jobs.filter((job) => job.availability_status === 'OPEN').length
  return (
    <section className="workspace" aria-labelledby="recruiter-dashboard-heading">
      <p className="eyebrow">Recruitment workspace</p><h1 id="recruiter-dashboard-heading">Recruiter dashboard</h1>
      <div className="feature-grid">
        <div className="feature-panel"><strong>{open}</strong><p>Open assigned jobs</p></div>
        <div className="feature-panel"><strong>{total}</strong><p>Applications received</p></div>
        <div className="feature-panel"><strong>{data.statuses.find((s) => s.status === 'INTERVIEW')?.count || 0}</strong><p>At interview stage</p></div>
      </div>
      <section className="feature-panel"><h2>Application stages</h2>
        {data.statuses.map((row) => <div className="stage-row" key={row.status}>
          <span>{statusLabel(row.status)}</span><progress value={Number(row.count)} max={total || 1} /><strong>{row.count}</strong>
        </div>)}
        {!total && <p>No applications for your assigned jobs yet.</p>}
      </section>
      <section className="feature-panel"><h2>Assigned jobs</h2>
        <ul className="assigned-jobs">{data.jobs.map((job) => <li key={job.job_id}>
          <span>{job.job_title} · {job.company_name}</span><strong>{job.applications} applications</strong>
        </li>)}</ul>
        {!data.jobs.length && <p>No jobs assigned yet.</p>}
        <button className="secondary-button" type="button" onClick={onPipeline}>Open application pipeline</button>
      </section>
    </section>
  )
}

export function CareerRoadmap({ api, candidateId }) {
  const [jobs, setJobs] = useState([])
  const [jobId, setJobId] = useState('')
  const [roadmap, setRoadmap] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [completed, setCompleted] = useState([])
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/jobs', { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(setJobs).catch(() => { if (!controller.signal.aborted) setError('Could not load jobs') })
    return () => controller.abort()
  }, [])
  async function generate(event) {
    event.preventDefault()
    if (!jobId) return
    setLoading(true); setError(''); setRoadmap(null)
    try {
      const result = await api(`/api/career-roadmap?jobId=${encodeURIComponent(jobId)}`)
      let saved = []
      try { saved = JSON.parse(localStorage.getItem(`talentra-roadmap-${candidateId}-${jobId}`)) || [] } catch { /* no saved progress */ }
      setCompleted(Array.isArray(saved) ? saved : [])
      setRoadmap(result)
    } catch (err) { setError(err.message || 'Could not generate roadmap') }
    finally { setLoading(false) }
  }
  function toggleStep(index) {
    const next = completed.includes(index) ? completed.filter((i) => i !== index) : [...completed, index]
    setCompleted(next)
    localStorage.setItem(`talentra-roadmap-${candidateId}-${jobId}`, JSON.stringify(next))
  }
  return (
    <section className="workspace" aria-labelledby="roadmap-heading">
      <p className="eyebrow">Career planning</p><h1 id="roadmap-heading">Career roadmap</h1>
      <p>Choose a job to compare its listed skills with your profile and build a learning plan.</p>
      <form className="profile-form" onSubmit={generate}>
        <label htmlFor="roadmap-job">Target job</label>
        <select id="roadmap-job" value={jobId} required disabled={loading} onChange={(e) => { setJobId(e.target.value); setRoadmap(null) }}>
          <option value="">Choose a job</option>
          {jobs.map((job) => <option key={job.job_id} value={job.job_id}>{job.job_title} · {job.company_name} · #{job.job_id}</option>)}
        </select>
        <button className="primary-button" disabled={!jobId || loading}>{loading ? 'Building plan…' : 'Build roadmap'}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {roadmap && <div className="feature-panel">
        <h2>{roadmap.job.job_title} learning plan</h2>
        <p><strong>Matched skills</strong> · {roadmap.matched.join(', ') || 'None listed in your profile'}</p>
        <p><strong>Skills to develop</strong> · {roadmap.missing.join(', ') || 'No listed gaps'}</p>
        <p>{completed.length} of {roadmap.steps.length} steps complete</p>
        <ol className="roadmap-steps">{roadmap.steps.map((step, index) => <li key={step.title}>
          <label><input type="checkbox" checked={completed.includes(index)} onChange={() => toggleStep(index)} /> <strong>{step.title}</strong></label>
          <p>{step.detail}</p>
        </li>)}</ol>
        {roadmap.missing.length > 5 && <p>Start with the first five gaps, then review the remaining skills above.</p>}
      </div>}
    </section>
  )
}
