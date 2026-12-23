import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { translate } from './i18n.js'
import { ApplicationTimeline, CareerRoadmap, CompanyExtras, RecruiterDashboard } from './PortalFeatures.jsx'

const demoAccounts = [
  { label: 'Candidate', email: 'candidate1@example.com' },
  { label: 'Employer', email: 'employer1@example.com' },
  { label: 'Recruiter', email: 'recruiter1@example.com' },
  { label: 'Admin', email: 'admin1@example.com' },
]

const formatSalary = (value) => value ? `₹${Math.round(Number(value) / 100000)}L` : 'Not disclosed'

async function readPublicJson(response) {
  if (!response.ok) throw new Error('Unable to connect to Talentra')
  return response.json()
}

function companyWebsite(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol) || /(^|\.)example\.(com|org|net)$/i.test(url.hostname)) return null
    return url.href
  } catch { return null }
}

function App() {
  const language = 'en'
  const [theme, setTheme] = useState(() => localStorage.getItem('talentra-theme') || 'light')
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jobPortalSession')) || null } catch { return null }
  })
  const [view, setView] = useState(() => /^#company\/\d+$/.test(window.location.hash) ? 'company-detail' : 'jobs')
  const [jobs, setJobs] = useState([])
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [companyJobs, setCompanyJobs] = useState([])
  const [companyJobsStatus, setCompanyJobsStatus] = useState('idle')
  const [gigs, setGigs] = useState([])
  const [applications, setApplications] = useState([])
  const [matches, setMatches] = useState([])
  const [savedJobs, setSavedJobs] = useState([])
  const [candidates, setCandidates] = useState([])
  const [messages, setMessages] = useState([])
  const [profile, setProfile] = useState({})
  const [resumeData, setResumeData] = useState({ profile: {}, resumes: [] })
  const [admin, setAdmin] = useState({ stats: {}, roles: [] })
  const [wallet, setWallet] = useState({ balance: 0, ledger: [] })
  const [subscriptions, setSubscriptions] = useState({ plans: [], assignments: [] })
  const [consultantRequests, setConsultantRequests] = useState([])
  const [adminUsers, setAdminUsers] = useState([])
  const [stats, setStats] = useState({ openJobs: 0, applications: 0, candidates: 0, companies: 0 })
  const [filters, setFilters] = useState({ q: '', location: '', type: '', company: '', minExperience: '', minSalary: '', maxSalary: '' })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeJob, setActiveJob] = useState(null)
  const detailRequest = useRef(0)
  const [applicationJob, setApplicationJob] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [menuOpen, setMenuOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const [coverError, setCoverError] = useState('')
  const [applicationError, setApplicationError] = useState('')
  const [pipelineErrors, setPipelineErrors] = useState({})
  const [submittingApplication, setSubmittingApplication] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [resetToken, setResetToken] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [profileDraft, setProfileDraft] = useState(() => {
    try { return JSON.parse(localStorage.getItem('talentra-profile-draft')) || {} } catch { return {} }
  })
  const [autosaveStatus, setAutosaveStatus] = useState('')
  const closeRef = useRef(null)
  const dialogHeadingRef = useRef(null)
  const mainRef = useRef(null)
  const dialogRef = useRef(null)
  const accountMenuRef = useRef(null)
  const accountButtonRef = useRef(null)
  const brandRef = useRef(null)
  const searchRef = useRef(null)
  const previousViewRef = useRef(view)
  const t = (key) => translate(language, key)

  const api = useCallback(async (path, options = {}) => {
    let accessToken = session?.token
    let response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    })
    if (response.status === 401 && session?.refreshToken && path !== '/api/auth/refresh') {
      const refreshResponse = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      })
      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json()
        const next = { ...session, token: refreshed.token, refreshToken: refreshed.refreshToken }
        localStorage.setItem('jobPortalSession', JSON.stringify(next))
        setSession(next)
        accessToken = refreshed.token
        response = await fetch(path, {
          ...options,
          headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            Authorization: `Bearer ${accessToken}`,
            ...options.headers,
          },
        })
      }
    }
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Request failed')
    return data
  }, [session])

  const loadPublic = useCallback(async () => {
    setLoading(true)
    setMessage(translate(language, 'loadingJobs'))
    try {
      const [jobData, companyData, gigData, statsData] = await Promise.all([
        fetch('/api/jobs').then(readPublicJson),
        fetch('/api/companies').then(readPublicJson),
        fetch('/api/gigs').then(readPublicJson),
        fetch('/api/stats').then(readPublicJson),
      ])
      if (![jobData, companyData, gigData].every(Array.isArray) || !statsData || typeof statsData !== 'object') {
        throw new Error('Unexpected public API response')
      }
      setJobs(jobData)
      setCompanies([...companyData].sort((a, b) =>
        a.company_name.localeCompare(b.company_name, 'en', { sensitivity: 'base' }),
      ))
      setGigs(gigData)
      setStats(statsData)
      setMessage(`${jobData.length} ${translate(language, 'openJobs').toLowerCase()}`)
    } catch {
      setMessage('Unable to connect to Talentra')
    } finally {
      setLoading(false)
    }
  }, [language])

  const loadWorkspace = useCallback(async () => {
    if (!session) return
    try {
      const role = session.user.roleName
      const applicationData = await api('/api/applications')
      setApplications(applicationData)

      if (role === 'CANDIDATE') {
        const [matchData, profileData, resume, saved, notificationData, walletData, subscriptionData] = await Promise.all([
          api(`/api/candidates/${session.user.candidateId}/matches`),
          api('/api/profile'),
          api('/api/resume'),
          api('/api/saved'),
          api('/api/notifications'),
          api('/api/wallet'),
          api('/api/subscriptions'),
        ])
        setMatches(matchData)
        setProfile(profileData)
        setResumeData(resume)
        setSavedJobs(saved)
        setMessages(notificationData)
        setWallet(walletData)
        setSubscriptions(subscriptionData)
      } else if (role === 'EMPLOYER' || role === 'RECRUITER') {
        const [candidateData, notificationData, subscriptionData] = await Promise.all([
          api('/api/candidates'),
          api('/api/notifications'),
          api('/api/subscriptions'),
        ])
        setCandidates(candidateData)
        setMessages(notificationData)
        setSubscriptions(subscriptionData)
      } else if (role === 'CONSULTANT') {
        const [candidateData, requestData, notificationData] = await Promise.all([
          api('/api/candidates'),
          api('/api/consultant/sourcing'),
          api('/api/notifications'),
        ])
        setCandidates(candidateData)
        setConsultantRequests(requestData)
        setMessages(notificationData)
      } else if (role === 'ADMIN') {
        const [overview, candidateData, users, subscriptionData] = await Promise.all([
          api('/api/admin/overview'),
          api('/api/candidates'),
          api('/api/admin/users'),
          api('/api/subscriptions'),
        ])
        setAdmin(overview)
        setCandidates(candidateData)
        setAdminUsers(users)
        setSubscriptions(subscriptionData)
      }
    } catch (error) {
      setMessage(error.message)
    }
  }, [api, session])

  useEffect(() => {
    const selectFromAddress = () => {
      const match = window.location.hash.match(/^#company\/(\d+)$/)
      if (!match) return
      setSelectedCompany(companies.find((company) => String(company.company_id) === match[1]) || null)
      setView('company-detail')
    }
    const onHashChange = (event) => {
      if (!window.location.hash.startsWith('#company/') && event.oldURL.includes('#company/')) {
        setSelectedCompany(null)
        setView('companies')
      } else {
        selectFromAddress()
      }
    }
    selectFromAddress()
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [companies])

  useEffect(() => {
    if (view !== 'company-detail' && window.location.hash.startsWith('#company/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [view])

  useEffect(() => {
    if (view !== 'company-detail' || !selectedCompany) return undefined
    const controller = new AbortController()
    setCompanyJobs([])
    setCompanyJobsStatus('loading')
    fetch(`/api/jobs?companyId=${encodeURIComponent(selectedCompany.company_id)}`, { signal: controller.signal })
      .then(readPublicJson)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Unexpected jobs response')
        if (!controller.signal.aborted) {
          setCompanyJobs(data)
          setCompanyJobsStatus('ready')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setCompanyJobsStatus('error')
      })
    return () => controller.abort()
  }, [view, selectedCompany])

  useEffect(() => { void Promise.resolve().then(loadPublic) }, [loadPublic])
  useEffect(() => { void Promise.resolve().then(loadWorkspace) }, [loadWorkspace])

  useEffect(() => {
    if (!session?.token) return undefined
    const socket = io({ auth: { token: session.token } })
    socket.on('notification', (payload) => {
      setMessages((current) => [payload, ...current])
      setMessage(payload.title || 'New notification')
    })
    return () => socket.disconnect()
  }, [session?.token])

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = 'ltr'
    localStorage.setItem('talentra-language', language)
  }, [language])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('talentra-theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#0d1512' : '#12372a',
    )
  }, [theme])

  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target
      const isTyping = target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target instanceof HTMLSelectElement
        || target?.isContentEditable
      if (event.key === '/' && !isTyping) {
        event.preventDefault()
        setView('jobs')
        requestAnimationFrame(() => searchRef.current?.focus())
      } else if (event.key.toLowerCase() === 'n' && !isTyping) {
        event.preventDefault()
        setNotificationOpen((open) => !open)
      } else if (event.key.toLowerCase() === 't' && !isTyping) {
        event.preventDefault()
        setTheme((current) => current === 'dark' ? 'light' : 'dark')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (previousViewRef.current !== view) {
      mainRef.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
      previousViewRef.current = view
    }
  }, [view])

  useEffect(() => {
    if (!activeJob && !applicationJob && !showAuth) return undefined
    const previous = document.activeElement
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    if (dialogHeadingRef.current) {
      dialogHeadingRef.current.focus()
    } else {
      closeRef.current?.focus()
    }
    return () => {
      if (dialog?.open) dialog.close()
      previous?.focus()
    }
  }, [activeJob, applicationJob, showAuth])

  useEffect(() => {
    if (!menuOpen) return
    accountMenuRef.current?.querySelector('button')?.focus()
  }, [menuOpen])

  async function openJobDetails(job) {
    const request = ++detailRequest.current
    setActiveJob({ ...job, detailLoading: true })
    try {
      const response = await fetch(`/api/jobs/${encodeURIComponent(job.job_id)}`)
      if (!response.ok) throw new Error('Job details are unavailable.')
      const details = await response.json()
      if (request === detailRequest.current) {
        setActiveJob((current) => current?.job_id === job.job_id ? details : current)
      }
    } catch {
      if (request === detailRequest.current) {
        setActiveJob((current) => current?.job_id === job.job_id ? { ...current, detailLoading: false, detailError: true } : current)
      }
    }
  }

  async function runSearch(event) {
    event.preventDefault()
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (String(value).trim()) params.set(key, String(value).trim())
    })
    try {
      const response = await fetch(`/api/jobs?${params}`)
      if (!response.ok) throw new Error('Search service is unavailable')
      const results = await response.json()
      setJobs(results)
      setMessage(`${results.length} job${results.length === 1 ? '' : 's'} found`)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  function saveSession(payload) {
    const next = { token: payload.token, refreshToken: payload.refreshToken || null, user: payload.user }
    localStorage.setItem('jobPortalSession', JSON.stringify(next))
    setSession(next)
    setShowAuth(false)
    setMessage(`Welcome, ${payload.user.fullName}`)
    requestAnimationFrame(() => accountButtonRef.current?.focus())
  }

  async function authenticate(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const payload = await api(`/api/auth/${authMode}`, {
        method: 'POST',
        body: JSON.stringify({
          email: String(form.get('email') || ''),
          password: String(form.get('password') || ''),
          fullName: String(form.get('fullName') || ''),
          city: String(form.get('city') || ''),
          roleName: String(form.get('roleName') || 'CANDIDATE'),
        }),
      })
      saveSession(payload)
    } catch (error) {
      setAuthError(error.message)
      setMessage(error.message)
    }
  }

  async function requestPasswordReset(event) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email') || '')
    try {
      const result = await api('/api/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setResetToken(result.resetToken || '')
      setAuthMode('reset-complete')
      setMessage(result.message)
    } catch (error) {
      setAuthError(error.message)
      setMessage(error.message)
    }
  }

  async function completePasswordReset(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      setMessage((await api('/api/auth/password-reset/complete', {
        method: 'POST',
        body: JSON.stringify({
          token: form.get('token'),
          password: form.get('password'),
        }),
      })).message)
      setAuthMode('login')
      setResetToken('')
      setAuthError('')
    } catch (error) {
      setAuthError(error.message)
      setMessage(error.message)
    }
  }

  async function demoLogin(account) {
    try {
      saveSession(await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: account.email, password: 'Talentra123!' }),
      }))
    } catch (error) {
      setMessage(error.message)
    }
  }

  function logout() {
    if (session?.token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      }).catch(() => null)
    }
    localStorage.removeItem('jobPortalSession')
    setSession(null)
    setView('jobs')
    setMenuOpen(false)
    setMessage('Signed out')
    requestAnimationFrame(() => brandRef.current?.focus())
  }

  function openApplication(job) {
    if (!session) {
      setActiveJob(null)
      setAuthMode('login')
      setShowAuth(true)
      setMessage('Sign in as a candidate to apply')
      return
    }
    if (session.user.roleName !== 'CANDIDATE') {
      setMessage('Application submission is available only to candidate accounts')
      return
    }
    setCoverError('')
    setApplicationError('')
    setActiveJob(null)
    setApplicationJob(job)
  }

  async function submitApplication(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const coverLetter = String(form.get('coverLetter') || '').trim()
    if (coverLetter.length < 20) {
      setCoverError('Cover note must contain at least 20 characters')
      setMessage('Cover note must contain at least 20 characters')
      event.currentTarget.elements.coverLetter?.focus()
      return
    }
    try {
      setCoverError('')
      setApplicationError('')
      setSubmittingApplication(true)
      const result = await api('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: applicationJob.job_id,
          resumeUrl: form.get('resumeUrl'),
          coverLetter,
          consent: form.get('consent') === 'on',
        }),
      })
      setMessage(result.message)
      setApplicationJob(null)
      await loadWorkspace()
      await loadPublic()
    } catch (error) {
      setApplicationError(error.message)
      setMessage(error.message)
    } finally {
      setSubmittingApplication(false)
    }
  }

  async function toggleSaved(jobId) {
    if (!session || session.user.roleName !== 'CANDIDATE') {
      setShowAuth(true)
      setMessage('Sign in to save jobs')
      return
    }
    const exists = savedJobs.some((job) => job.job_id === jobId)
    try {
      await api(exists ? `/api/saved/${jobId}` : '/api/saved', {
        method: exists ? 'DELETE' : 'POST',
        body: exists ? undefined : JSON.stringify({ jobId }),
      })
      setSavedJobs((current) => exists ? current.filter((job) => job.job_id !== jobId) : [...current, jobs.find((job) => job.job_id === jobId)].filter(Boolean))
      setMessage(exists ? 'Job removed from saved jobs' : 'Job saved')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function updateProfile(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      setMessage((await api('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          city: form.get('city'),
          highestQualification: form.get('highestQualification'),
          totalExperience: form.get('totalExperience'),
          currentJobTitle: form.get('currentJobTitle'),
          expectedSalary: form.get('expectedSalary'),
        }),
      })).message)
      localStorage.removeItem('talentra-profile-draft')
      setProfileDraft({})
      setAutosaveStatus('')
      await loadWorkspace()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function saveProfileDraft(event) {
    const form = event.currentTarget
    const draft = Object.fromEntries(new FormData(form).entries())
    localStorage.setItem('talentra-profile-draft', JSON.stringify(draft))
    setProfileDraft(draft)
    setAutosaveStatus('Draft saved locally')
  }

  async function saveResume(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      setMessage((await api('/api/resume', {
        method: 'POST',
        body: JSON.stringify({
          title: form.get('title'),
          language: form.get('language'),
          url: form.get('url'),
        }),
      })).message)
      await loadWorkspace()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function uploadResume(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const file = formElement.elements.resumeFile.files[0]
    if (!file) {
      setMessage('Choose a PDF, DOC, or DOCX resume file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Resume file must be 5 MB or smaller')
      return
    }
    const form = new FormData()
    form.set('resume', file)
    setUploading(true)
    setUploadProgress(0)
    setMessage('Uploading resume...')
    await new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      request.open('POST', '/api/resume/upload')
      if (session?.token) request.setRequestHeader('Authorization', `Bearer ${session.token}`)
      request.upload.addEventListener('progress', (progressEvent) => {
        if (!progressEvent.lengthComputable) return
        setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100))
      })
      request.addEventListener('load', () => {
        let result = {}
        try { result = JSON.parse(request.responseText) } catch { result = {} }
        if (request.status >= 200 && request.status < 300) {
          setUploadProgress(100)
          setMessage(result.message || 'Resume uploaded successfully')
          resolve(result)
        } else {
          reject(new Error(result.error || 'Resume upload failed'))
        }
      })
      request.addEventListener('error', () => reject(new Error('Resume upload failed')))
      request.addEventListener('abort', () => reject(new Error('Resume upload was cancelled')))
      request.send(form)
    })
      .then(async () => {
        formElement.reset()
        await loadWorkspace()
      })
      .catch((error) => setMessage(error.message))
      .finally(() => setUploading(false))
  }

  async function updateStatus(applicationId, status) {
    try {
      setMessage((await api(`/api/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })).message)
      await loadWorkspace()
    } catch (error) {
      setPipelineErrors((current) => ({ ...current, [applicationId]: error.message }))
      setMessage(error.message)
    }
  }

  async function withdrawApplication(applicationId) {
    try {
      setMessage((await api(`/api/applications/${applicationId}/withdraw`, { method: 'PATCH' })).message)
      await loadWorkspace()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function postJob(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
      try {
        setMessage((await api('/api/jobs', {
          method: 'POST',
          body: JSON.stringify({
            jobTitle: form.get('jobTitle'),
            jobType: form.get('jobType'),
            experienceRequired: form.get('experienceRequired'),
            salaryMin: form.get('salaryMin'),
            salaryMax: form.get('salaryMax'),
            jobDescription: form.get('jobDescription'),
            responsibilities: form.get('responsibilities'),
            requirements: form.get('requirements'),
            benefits: form.get('benefits'),
          }),
        })).message)
        formElement.reset()
        await loadPublic()
        setView('jobs')
      } catch (error) {
        setMessage(error.message)
  }
    }

    async function applyGig(gigId) {
      if (!session || session.user.roleName !== 'CANDIDATE') {
        setAuthMode('login')
        setShowAuth(true)
        setMessage('Sign in as a candidate to apply for gigs')
        return
      }
      try {
        setMessage((await api(`/api/gigs/${gigId}/applications`, {
          method: 'POST',
        })).message)
        await loadPublic()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function topUpWallet() {
      const idempotencyKey = `wallet-${session.user.userId}-${Date.now()}`
      try {
        const order = await api('/api/payments/create-order', {
          method: 'POST',
          body: JSON.stringify({ amount: 1000, currency: 'INR', idempotencyKey }),
        })
        if (!order.clientSecret) {
          await api('/api/payments/webhook', {
            method: 'POST',
            body: JSON.stringify({ idempotencyKey, status: 'SUCCEEDED' }),
          })
        }
        setMessage(order.clientSecret ? 'Payment intent created' : 'Wallet topped up')
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function activateSubscription(planId) {
      try {
        setMessage((await api('/api/subscriptions', {
          method: 'POST',
          body: JSON.stringify({ planId }),
        })).message)
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function shortlistCandidate(sourcingId, candidateId) {
      try {
        setMessage((await api(`/api/consultant/sourcing/${sourcingId}/shortlist`, {
          method: 'POST',
          body: JSON.stringify({ candidateId }),
        })).message)
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function addRecruiterNote(event, applicationId) {
      event.preventDefault()
      const formElement = event.currentTarget
      const form = new FormData(formElement)
      try {
        setMessage((await api(`/api/recruiter/applications/${applicationId}/notes`, {
          method: 'POST',
          body: JSON.stringify({ noteText: form.get('noteText') }),
        })).message)
        formElement.reset()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function scheduleInterview(event, applicationId) {
      event.preventDefault()
      const formElement = event.currentTarget
      const form = new FormData(formElement)
      try {
        setMessage((await api(`/api/recruiter/applications/${applicationId}/interviews`, {
          method: 'POST',
          body: JSON.stringify({
            scheduledAt: form.get('scheduledAt'),
            durationMinutes: form.get('durationMinutes'),
            meetingUrl: form.get('meetingUrl'),
            notes: form.get('notes'),
          }),
        })).message)
        formElement.reset()
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function bulkStatus(status) {
      const applicationIds = applications.map((application) => application.application_id)
      if (!applicationIds.length) return
      try {
        setMessage((await api('/api/recruiter/applications/bulk-status', {
          method: 'PATCH',
          body: JSON.stringify({ applicationIds, status }),
        })).message)
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    async function updateAdminRole(userId, roleName) {
      try {
        setMessage((await api(`/api/admin/users/${userId}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ roleName }),
        })).message)
        await loadWorkspace()
      } catch (error) {
        setMessage(error.message)
      }
    }

    function handleAccountMenuKeyDown(event) {
        const items = [...(accountMenuRef.current?.querySelectorAll('button') || [])]
      const currentIndex = items.indexOf(document.activeElement)
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenuOpen(false)
        accountButtonRef.current?.focus()
      } else if (event.key === 'Tab') {
        setMenuOpen(false)
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const direction = event.key === 'ArrowDown' ? 1 : -1
        items[(currentIndex + direction + items.length) % items.length]?.focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        items[0]?.focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        items.at(-1)?.focus()
      }
    }

  const role = session?.user.roleName
  const savedIds = new Set(savedJobs.map((job) => job.job_id))
  const appliedJobIds = new Set(applications.map((application) => application.job_id))

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="topbar">
        <button ref={brandRef} className="brand" type="button" onClick={() => setView('jobs')} aria-label="Go to Talentra home">
          <span className="brand-mark" aria-hidden="true">T</span><span>Talentra</span>
        </button>
        <button className="mobile-nav-toggle" type="button" aria-expanded={mobileNavOpen} aria-controls="primary-navigation" onClick={() => setMobileNavOpen((open) => !open)}>
          <span aria-hidden="true">☰</span><span className="sr-only">Toggle navigation</span>
        </button>
        <nav id="primary-navigation" className={`desktop-nav ${mobileNavOpen ? 'open' : ''}`} aria-label="Primary navigation">
          <button className={view === 'jobs' ? 'active' : ''} aria-current={view === 'jobs' ? 'page' : undefined} type="button" onClick={() => { setView('jobs'); setMobileNavOpen(false) }}>{t('jobs')}</button>
          <button className={view === 'companies' ? 'active' : ''} aria-current={view === 'companies' ? 'page' : undefined} type="button" onClick={() => { setView('companies'); setMobileNavOpen(false) }}>{t('companies')}</button>
          <button className={view === 'gigs' ? 'active' : ''} aria-current={view === 'gigs' ? 'page' : undefined} type="button" onClick={() => { setView('gigs'); setMobileNavOpen(false) }}>{t('gigs')}</button>
          {role === 'CANDIDATE' && (
            <>
              <button className={view === 'applications' ? 'active' : ''} aria-current={view === 'applications' ? 'page' : undefined} type="button" onClick={() => { setView('applications'); setMobileNavOpen(false) }}>{t('applications')}</button>
              <button className={view === 'roadmap' ? 'active' : ''} type="button" onClick={() => { setView('roadmap'); setMobileNavOpen(false) }}>Career roadmap</button>
              <button className={view === 'saved' ? 'active' : ''} aria-current={view === 'saved' ? 'page' : undefined} type="button" onClick={() => { setView('saved'); setMobileNavOpen(false) }}>{t('saved')}</button>
            </>
          )}

          {(role === 'EMPLOYER' || role === 'RECRUITER' || role === 'ADMIN') && (
            <>
              <button className={view === 'pipeline' ? 'active' : ''} aria-current={view === 'pipeline' ? 'page' : undefined} type="button" onClick={() => { setView('pipeline'); setMobileNavOpen(false) }}>{t('pipeline')}</button>
              <button className={view === 'post-job' ? 'active' : ''} aria-current={view === 'post-job' ? 'page' : undefined} type="button" onClick={() => { setView('post-job'); setMobileNavOpen(false) }}>{t('postJob')}</button>
            </>
          )}
          {role === 'RECRUITER' && (
            <button className={view === 'recruiter-dashboard' ? 'active' : ''} type="button" onClick={() => { setView('recruiter-dashboard'); setMobileNavOpen(false) }}>Recruiter dashboard</button>
          )}
          {role === 'CONSULTANT' && (
            <button className={view === 'consultant' ? 'active' : ''} aria-current={view === 'consultant' ? 'page' : undefined} type="button" onClick={() => { setView('consultant'); setMobileNavOpen(false) }}>{t('sourcing')}</button>
          )}
          {role === 'ADMIN' && (
            <button className={view === 'admin' ? 'active' : ''} aria-current={view === 'admin' ? 'page' : undefined} type="button" onClick={() => { setView('admin'); setMobileNavOpen(false) }}>{t('admin')}</button>
          )}
        </nav>
        <div className="top-actions">

          <button className="icon-button" type="button" aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')} aria-pressed={theme === 'dark'} onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀' : '☾'}</button>
          {session && (
            <div className="notification-wrap">
              <button className="icon-button" type="button" aria-label={t('notifications')} aria-expanded={notificationOpen} aria-controls="notification-center" onClick={() => setNotificationOpen((open) => !open)}>🔔<span className="notification-count">{messages.length}</span></button>
                <section id="notification-center" className="notification-panel" aria-labelledby="notification-heading" hidden={!notificationOpen}>
                  <h2 id="notification-heading">{t('notifications')}</h2>
                  {messages.map((item) => <article key={item.notification_id}><strong>{item.title}</strong><p>{item.message}</p></article>)}
                  {!messages.length && <p>{t('noNotifications')}</p>}
                  <button className="text-button" type="button" onClick={() => setMessages([])}>Clear notifications</button>
                </section>
            </div>
          )}
          {session ? (
            <div className="account-wrap">
              <button ref={accountButtonRef} className="account-button" type="button" aria-label={`Account menu for ${session.user.fullName}`} aria-expanded={menuOpen} aria-controls="account-menu" onClick={() => setMenuOpen((open) => !open)}>
                <span className="avatar" aria-hidden="true">{session.user.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>
                <span>{session.user.fullName}</span>
              </button>
                <div ref={accountMenuRef} id="account-menu" className="account-menu" hidden={!menuOpen} onKeyDown={handleAccountMenuKeyDown}>
                  {role === 'CANDIDATE' && (
                    <>
                      <button type="button" onClick={() => { setView('profile'); setMenuOpen(false) }}>{t('profile')}</button>
                      <button type="button" onClick={() => { setView('resume'); setMenuOpen(false) }}>{t('resume')}</button>
                      <button type="button" onClick={() => { setView('messages'); setMenuOpen(false) }}>{t('messages')}</button>
                    </>
                  )}
                  <button type="button" onClick={() => { setView('wallet'); setMenuOpen(false) }}>{t('wallet')}</button>
                  <button type="button" onClick={() => { setView('subscriptions'); setMenuOpen(false) }}>{t('subscriptions')}</button>
                  <button type="button" onClick={logout}>{t('signOut')}</button>
                </div>
            </div>
          ) : (
            <button className="login-button" type="button" onClick={() => setShowAuth(true)}>{t('signIn')}</button>
          )}
        </div>
      </header>

      <main id="main-content" ref={mainRef} tabIndex="-1">
        <div className="sr-only" role="status" aria-live="polite">{message}</div>

        {view === 'jobs' && (
          <>
            <section className="hero" aria-labelledby="jobs-page-title">
              <div className="hero-copy">
                <p className="eyebrow">Find your next opportunity</p>
                <h1 id="jobs-page-title">Work that matches your ambition.</h1>
              </div>
              <form className="search-form" role="search" onSubmit={runSearch}>
                <div className="search-field">
                  <label htmlFor="job-search">Job title or skill</label>
                  <input ref={searchRef} id="job-search" type="search" value={filters.q} placeholder="Engineer, SQL, Designer..." onChange={(event) => setFilters({ ...filters, q: event.target.value })} />
                </div>
                <div className="search-field">
                  <label htmlFor="location-search">Location</label>
                  <input id="location-search" type="search" value={filters.location} placeholder="Chennai, Bengaluru..." onChange={(event) => setFilters({ ...filters, location: event.target.value })} />
                </div>
                <div className="search-field">
                  <label htmlFor="job-type">Job type</label>
                  <select id="job-type" value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
                    <option value="">Any type</option><option>Full-time</option><option>Contract</option><option>Hybrid</option><option>Remote</option>
                  </select>
                </div>
                <div className="search-field">
                  <label htmlFor="company-search">Company</label>
                  <input id="company-search" type="search" value={filters.company} placeholder="Acme Analytics, Nova Systems..." onChange={(event) => setFilters({ ...filters, company: event.target.value })} />
                </div>
                <div className="search-field">
                  <label htmlFor="experience-search">Minimum experience</label>
                  <input id="experience-search" type="number" min="0" value={filters.minExperience} onChange={(event) => setFilters({ ...filters, minExperience: event.target.value })} />
                </div>
                <div className="search-field">
                  <label htmlFor="salary-search">Minimum salary (₹)</label>
                  <input id="salary-search" type="number" min="0" value={filters.minSalary} onChange={(event) => setFilters({ ...filters, minSalary: event.target.value })} />
                </div>
                <button className="search-button" type="submit">Search</button>
              </form>
            </section>

            <section className="stats-strip" aria-label="Job portal overview">
              <div><strong>{stats.openJobs}</strong><span>Open jobs</span></div>
              <div><strong>{stats.companies}</strong><span>Companies</span></div>
              <div><strong>{stats.candidates}</strong><span>Candidates</span></div>
              <div><strong>{stats.applications}</strong><span>Applications</span></div>
            </section>

            <div className="discovery-layout">
              <section aria-labelledby="open-jobs-heading">
                <div className="section-heading"><div><p className="eyebrow">Latest roles</p><h2 id="open-jobs-heading">Open jobs</h2></div><span>{jobs.length} results</span></div>
                {loading ? (
                  <div className="job-skeletons" aria-busy="true" aria-label={t('loadingJobs')}>
                    {[1, 2, 3].map((item) => <div className="job-skeleton" key={item}><span /><span /><span /></div>)}
                  </div>
                ) : (
                  <div className="job-list">
                    {jobs.map((job) => (
                      <article className="job-card" key={job.job_id}>
                        <div className="company-logo" aria-hidden="true">{job.company_name?.[0] || 'J'}</div>
                        <div className="job-info">
                          <h3>{job.job_title}</h3>
                          <p>{job.company_name} · {job.city || 'Location flexible'}</p>
                          <div className="job-meta"><span>{job.job_type}</span><span>{job.experience_required} yrs</span><span>{formatSalary(job.salary_min)}–{formatSalary(job.salary_max)}</span></div>
                          <div className="skill-list">{(job.skills || '').split(',').filter(Boolean).map((skill) => <span key={skill.trim()}>{skill.trim()}</span>)}</div>
                        </div>
                        <div className="job-actions">
                          <button className={`save-button ${savedIds.has(job.job_id) ? 'saved' : ''}`} type="button" aria-label={savedIds.has(job.job_id) ? `Unsave ${job.job_title}` : `Save ${job.job_title}`} onClick={() => toggleSaved(job.job_id)}>★</button>
                          <button className="details-button" type="button" onClick={() => openJobDetails(job)}>View job</button>
                          <button className="primary-button" type="button" disabled={appliedJobIds.has(job.job_id)} onClick={() => openApplication(job)}>{appliedJobIds.has(job.job_id) ? 'Applied' : 'Apply'}</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {role === 'CANDIDATE' && (
                <aside className="match-panel" aria-labelledby="matches-heading">
                  <p className="eyebrow">Recommended</p><h2 id="matches-heading">Top matches</h2>
                  {matches.slice(0, 5).map((match) => (
                    <button className="match-row" type="button" key={match.job_id} onClick={() => openJobDetails(match)}>
                      <span>{match.job_title}</span><strong>{Number(match.final_score).toFixed(0)}%</strong>
                    </button>
                  ))}
                  {!matches.length && <p className="empty-state compact">Matches appear after your profile and skills are added.</p>}
                </aside>
              )}
            </div>
          </>
        )}

        {view === 'company-detail' && !selectedCompany && (
          <section className="workspace">
            <h1>Company profile</h1>
            <p>{loading ? 'Loading company profile…' : 'Company profile could not be found.'}</p>
            <button type="button" onClick={() => setView('companies')}>All companies</button>
          </section>
        )}
        {view === 'company-detail' && selectedCompany && (
            <section className="workspace company-detail" aria-labelledby="company-detail-heading">
              <button className="back-button" type="button" onClick={() => setView('companies')}>← All companies</button>
              <div className="company-detail-header">
                <div className="company-logo large" aria-hidden="true">{selectedCompany.company_name?.[0]}</div>
                <div>
                  <p className="eyebrow">Company profile</p>
                  <h1 id="company-detail-heading">{selectedCompany.company_name}</h1>
                  <p>{selectedCompany.company_description || 'A growing employer with opportunities across multiple teams.'}</p>
                </div>
              </div>
              <dl className="company-detail-facts">
                <div><dt>Industry</dt><dd>{selectedCompany.industry || 'Multiple industries'}</dd></div>
                <div><dt>Location</dt><dd>{selectedCompany.city || 'Location flexible'}</dd></div>
                <div><dt>Founded</dt><dd>{selectedCompany.founded_year || '—'}</dd></div>
                <div><dt>Open roles</dt><dd>{selectedCompany.open_roles}</dd></div>
              </dl>
              <CompanyExtras key={selectedCompany.company_id} companyId={selectedCompany.company_id} />
              <div className="section-heading">
                <div><p className="eyebrow">Current opportunities</p><h2>Open jobs at {selectedCompany.company_name}</h2></div>
                <span>{companyJobsStatus === 'loading' ? 'Loading' : companyJobs.length + ' results'}</span>
              </div>
              <div className="job-list">
                {companyJobs.map((job) => (
                  <article className="job-card" key={job.job_id}>
                    <div className="company-logo" aria-hidden="true">{job.company_name?.[0] || 'J'}</div>
                    <div className="job-info">
                      <h3>{job.job_title}</h3>
                      <p>{job.company_name} · {job.city || 'Location flexible'}</p>
                      <div className="job-meta"><span>{job.job_type}</span><span>{job.experience_required} yrs</span><span>{formatSalary(job.salary_min)}–{formatSalary(job.salary_max)}</span></div>
                      <div className="skill-list">{(job.skills || '').split(',').filter(Boolean).map((skill) => <span key={skill.trim()}>{skill.trim()}</span>)}</div>
                    </div>
                    <div className="job-actions">
                      <button className="details-button" type="button" onClick={() => openJobDetails(job)}>View details</button>
                      <button className="primary-button" type="button" disabled={appliedJobIds.has(job.job_id)} onClick={() => openApplication(job)}>{appliedJobIds.has(job.job_id) ? 'Applied' : 'Apply'}</button>
                    </div>
                  </article>
                ))}
                {companyJobsStatus === 'error' && <p className="empty-state">Could not load company jobs.</p>}
                {companyJobsStatus === 'ready' && !companyJobs.length && <p className="empty-state">No open jobs are currently listed for this company.</p>}
              </div>
            </section>
          )}
        {view === 'companies' && (
          <section className="workspace" aria-labelledby="companies-heading">
            <p className="eyebrow">Company directory</p><h1 id="companies-heading">Explore companies</h1>
            <div className="company-grid">
              {companies.map((company) => (
                <article className="company-card" key={company.company_id}>
                  <div className="company-logo large" aria-hidden="true">{company.company_name?.[0]}</div>
                  <h2><a className="company-title-link" href={`#company/${company.company_id}`}>{company.company_name}</a></h2>
                  <p className="company-industry">{company.industry || 'Multiple industries'}</p>
                  <p>{company.company_description || 'A growing employer with opportunities across multiple teams.'}</p>
                  <dl className="company-facts">
                    <div><dt>Location</dt><dd>{company.city || 'Location flexible'}</dd></div>
                    <div><dt>Founded</dt><dd>{company.founded_year || '—'}</dd></div>
                    <div><dt>Open roles</dt><dd>{company.open_roles}</dd></div>
                  </dl>
                  {companyWebsite(company.website) && <a className="company-link" href={companyWebsite(company.website)} target="_blank" rel="noreferrer">Visit company website</a>}
                  <a className="company-link" href={`#company/${company.company_id}`}>View company profile</a>
                  <a className="details-button company-roles-link" href={`#company/${company.company_id}`}>
                    View {Number(company.open_roles)} open {Number(company.open_roles) === 1 ? 'role' : 'roles'}
                  </a>
                </article>
              ))}
            </div>
          </section>
        )}

        {view === 'gigs' && (
          <section className="workspace" aria-labelledby="gigs-heading">
            <p className="eyebrow">Project marketplace</p><h1 id="gigs-heading">Gig opportunities</h1>
            <div className="gig-grid">
              {gigs.map((gig) => <article className="gig-card" key={gig.gig_request_id}><span className="gig-status">{gig.status}</span><h2>{gig.title}</h2><p>{new Date(gig.start_at).toLocaleDateString()} – {new Date(gig.end_at).toLocaleDateString()}</p>{role === 'CANDIDATE' && <button className="primary-button" type="button" onClick={() => applyGig(gig.gig_request_id)}>Apply for gig</button>}</article>)}
              {!gigs.length && <p className="empty-state">No open gigs are available.</p>}
            </div>
          </section>
        )}

        {session && view === 'wallet' && (
          <section className="workspace" aria-labelledby="wallet-heading">
            <p className="eyebrow">Billing</p><h1 id="wallet-heading">Wallet</h1>
            <div className="wallet-summary"><strong>₹{Number(wallet.balance || 0).toFixed(2)}</strong><span>Available balance</span></div>
            <button className="primary-button" type="button" onClick={topUpWallet}>Add ₹1,000</button>
            <h2 className="subheading">Recent ledger</h2>
            <div className="ledger-list">
              {wallet.ledger.map((entry, index) => <article key={`${entry.created_at}-${index}`}><strong>{entry.entry_type}</strong><span>₹{Number(entry.amount).toFixed(2)}</span><time>{new Date(entry.created_at).toLocaleString()}</time></article>)}
              {!wallet.ledger.length && <p className="empty-state">No wallet transactions yet.</p>}
            </div>
          </section>
        )}

        {session && view === 'subscriptions' && (
          <section className="workspace" aria-labelledby="subscriptions-heading">
            <p className="eyebrow">Plans</p><h1 id="subscriptions-heading">Subscriptions</h1>
            <div className="plan-grid">
              {subscriptions.plans.map((plan) => <article key={plan.plan_id}><h2>{plan.plan_name}</h2><p>{plan.credit_limit} credits</p><strong>₹{Number(plan.monthly_price).toFixed(2)} / month</strong><button className="primary-button" type="button" onClick={() => activateSubscription(plan.plan_id)}>Activate</button></article>)}
            </div>
            <h2 className="subheading">Active licences</h2>
            <div className="role-grid">
              {subscriptions.assignments.map((assignment) => <article key={assignment.licence_id}><strong>{assignment.plan_name}</strong><span>{assignment.start_date} – {assignment.end_date}</span></article>)}
              {!subscriptions.assignments.length && <p className="empty-state">No active subscription.</p>}
            </div>
          </section>
        )}

        {role === 'CONSULTANT' && view === 'consultant' && (
          <section className="workspace" aria-labelledby="consultant-heading">
            <p className="eyebrow">Consultant workspace</p><h1 id="consultant-heading">Sourcing requests</h1>
            <div className="consultant-grid">
              {consultantRequests.map((request) => <article key={request.sourcing_id}><h2>{request.job_title}</h2><p>{request.company_name} · {request.request_status}</p><form onSubmit={(event) => { event.preventDefault(); shortlistCandidate(request.sourcing_id, Number(new FormData(event.currentTarget).get('candidateId'))) }}><label htmlFor={`candidate-${request.sourcing_id}`}>Candidate</label><select id={`candidate-${request.sourcing_id}`} name="candidateId" required><option value="">Select candidate</option>{candidates.map((candidate) => <option key={candidate.candidate_id} value={candidate.candidate_id}>{candidate.first_name} {candidate.last_name}</option>)}</select><button className="primary-button" type="submit">Shortlist</button></form></article>)}
              {!consultantRequests.length && <p className="empty-state">No sourcing requests assigned.</p>}
            </div>
          </section>
        )}

        {(role === 'EMPLOYER' || role === 'RECRUITER' || role === 'ADMIN') && view === 'post-job' && (
          <section className="workspace" aria-labelledby="post-job-heading">
            <p className="eyebrow">Recruitment workspace</p><h1 id="post-job-heading">Post a job</h1>
            <form className="profile-form" onSubmit={postJob}>
              <div><label htmlFor="job-title">Job title *</label><input id="job-title" name="jobTitle" required /></div>
              <div><label htmlFor="job-type-post">Job type *</label><select id="job-type-post" name="jobType" required><option>Full-time</option><option>Contract</option><option>Hybrid</option><option>Remote</option></select></div>
              <div><label htmlFor="job-experience">Experience required *</label><input id="job-experience" name="experienceRequired" type="number" min="0" required /></div>
              <div><label htmlFor="job-salary-min">Minimum salary *</label><input id="job-salary-min" name="salaryMin" type="number" min="0" required /></div>
              <div><label htmlFor="job-salary-max">Maximum salary *</label><input id="job-salary-max" name="salaryMax" type="number" min="0" required /></div>
              <div><label htmlFor="job-description">Job description *</label><textarea id="job-description" name="jobDescription" required minLength="30" /></div>
              <div><label htmlFor="job-responsibilities">Responsibilities *</label><textarea id="job-responsibilities" name="responsibilities" required minLength="30" /></div>
              <div><label htmlFor="job-requirements">Requirements *</label><textarea id="job-requirements" name="requirements" required minLength="30" /></div>
              <div><label htmlFor="job-benefits">Benefits</label><textarea id="job-benefits" name="benefits" /></div>
              <button className="primary-button" type="submit">Publish job</button>
            </form>
          </section>
        )}

        {role === 'CANDIDATE' && view === 'profile' && (
          <section className="workspace" aria-labelledby="profile-heading">
            <p className="eyebrow">My account</p><h1 id="profile-heading">Profile</h1>
            <form className="profile-form" onSubmit={updateProfile} onInput={saveProfileDraft}>
              <div><label htmlFor="profile-city">City</label><input id="profile-city" name="city" autoComplete="address-level2" defaultValue={profileDraft.city ?? profile.city ?? ''} /></div>
              <div><label htmlFor="profile-qualification">Highest qualification</label><input id="profile-qualification" name="highestQualification" defaultValue={profileDraft.highestQualification ?? profile.highest_qualification ?? ''} /></div>
              <div><label htmlFor="profile-experience">Experience (years)</label><input id="profile-experience" name="totalExperience" type="number" min="0" step="0.5" defaultValue={profileDraft.totalExperience ?? profile.total_experience ?? 0} /></div>
              <div><label htmlFor="profile-title">Current job title</label><input id="profile-title" name="currentJobTitle" autoComplete="organization-title" defaultValue={profileDraft.currentJobTitle ?? profile.current_job_title ?? ''} /></div>
              <div><label htmlFor="profile-salary">Expected salary (₹)</label><input id="profile-salary" name="expectedSalary" type="number" min="0" defaultValue={profileDraft.expectedSalary ?? profile.expected_salary ?? 0} /></div>
              <p className="autosave-status" role="status">{autosaveStatus}</p>
              <button className="primary-button" type="submit">Save profile</button>
            </form>
          </section>
        )}

        {role === 'CANDIDATE' && view === 'resume' && (
          <section className="workspace" aria-labelledby="resume-heading">
            <p className="eyebrow">Career documents</p><h1 id="resume-heading">Resume</h1>
            <div className="resume-layout">
              <form className="profile-form" onSubmit={uploadResume} aria-busy={uploading}>
                <div>
                  <label htmlFor="resume-file">Upload resume file</label>
                  <input id="resume-file" name="resumeFile" type="file" required aria-describedby="resume-file-help" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
                  <small id="resume-file-help">PDF, DOC, or DOCX; maximum 5 MB.</small>
                </div>
                <button className="primary-button" type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Upload resume'}</button>
                {uploading && <progress aria-label={t('uploadProgress')} max="100" value={uploadProgress}>{uploadProgress}%</progress>}
              </form>
              <form className="profile-form" onSubmit={saveResume}>
                <div><label htmlFor="resume-title">Resume title</label><input id="resume-title" name="title" required defaultValue="My Primary Resume" /></div>
                <div><label htmlFor="resume-language">Language</label><input id="resume-language" name="language" defaultValue="en" /></div>
                <div><label htmlFor="resume-save-url">Resume link</label><input id="resume-save-url" name="url" type="url" autoComplete="url" placeholder="https://..." defaultValue={resumeData.profile.resume_link || ''} /></div>
                <button className="primary-button" type="submit">Save resume</button>
              </form>
              <aside className="resume-list" aria-label="Saved resume versions">
                <h2>Versions</h2>
                {resumeData.resumes.map((resume) => <article key={resume.id}><strong>{resume.resume_title}</strong><span>Version {resume.version_number}</span>{resume.resume_url && <a href={resume.resume_url} target="_blank" rel="noreferrer">Open resume</a>}</article>)}
                {!resumeData.resumes.length && <p className="empty-state compact">No resume versions saved yet.</p>}
              </aside>
            </div>
          </section>
        )}

        {role === 'CANDIDATE' && view === 'roadmap' && <CareerRoadmap api={api} candidateId={session.user.candidateId} />}
        {role === 'RECRUITER' && view === 'recruiter-dashboard' && <RecruiterDashboard api={api} onPipeline={() => setView('pipeline')} />}

        {role === 'CANDIDATE' && view === 'applications' && (
          <section className="workspace" aria-labelledby="applications-heading">
            <p className="eyebrow">My activity</p><h1 id="applications-heading">Applications</h1>
            <div className="application-list">
              {applications.map((application) => (
                <article className="application-card" key={application.application_id}>
                  <div><h2>{application.job_title}</h2><p>{application.company_name} · {application.job_type}</p></div>
                  <div className="application-actions"><span className={`status-badge status-${application.status.toLowerCase()}`}>{application.status}</span>{!['WITHDRAWN','COMPLETED','REJECTED'].includes(application.status) && <button className="secondary-button" type="button" onClick={() => withdrawApplication(application.application_id)}>Withdraw</button>}</div>
                  <ApplicationTimeline applicationId={application.application_id} api={api} />
                </article>
              ))}
              {!applications.length && <p className="empty-state">No applications submitted.</p>}
            </div>
          </section>
        )}

        {role === 'CANDIDATE' && view === 'saved' && (
          <section className="workspace" aria-labelledby="saved-heading">
            <p className="eyebrow">My shortlist</p><h1 id="saved-heading">Saved jobs</h1>
            <div className="job-list">
              {savedJobs.map((job) => <article className="job-card" key={job.job_id}><div className="company-logo" aria-hidden="true">{job.company_name?.[0]}</div><div className="job-info"><h2>{job.job_title}</h2><p>{job.company_name} · {job.city}</p></div><button className="secondary-button" type="button" onClick={() => toggleSaved(job.job_id)}>Remove</button></article>)}
              {!savedJobs.length && <p className="empty-state">No saved jobs yet.</p>}
            </div>
          </section>
        )}

        {role === 'CANDIDATE' && view === 'messages' && (
          <section className="workspace" aria-labelledby="messages-heading">
            <p className="eyebrow">Inbox</p><h1 id="messages-heading">Messages</h1>
            <div className="message-list">{messages.map((item) => <article key={item.notification_id}><h2>{item.title}</h2><p>{item.message}</p></article>)}</div>
            {!messages.length && <p className="empty-state">No messages yet.</p>}
          </section>
        )}

        {(role === 'EMPLOYER' || role === 'RECRUITER' || role === 'ADMIN') && view === 'pipeline' && (
          <section className="workspace" aria-labelledby="pipeline-heading">
            <p className="eyebrow">Recruitment workspace</p><h1 id="pipeline-heading">Application pipeline</h1>
            <div className="table-wrap" tabIndex="0" role="region" aria-label="Application pipeline table">
              <table>
                <caption className="sr-only">Candidate application pipeline</caption>
                <thead><tr><th scope="col">Candidate</th><th scope="col">Job</th><th scope="col">Company</th><th scope="col">Status</th><th scope="col">Update</th></tr></thead>
                <tbody>{applications.map((application) => (
                  <tr key={application.application_id}>
                    <th scope="row">{application.first_name} {application.last_name}</th><td>{application.job_title}</td><td>{application.company_name}</td>
                    <td><span className={`status-badge status-${application.status.toLowerCase()}`}>{application.status}</span></td>
                    <td>
                      <label className="sr-only" htmlFor={`status-${application.application_id}`}>Update status for {application.first_name} {application.last_name}</label>
                      <select id={`status-${application.application_id}`} value={application.status} aria-invalid={Boolean(pipelineErrors[application.application_id])} aria-describedby={pipelineErrors[application.application_id] ? `status-error-${application.application_id}` : undefined} onChange={(event) => updateStatus(application.application_id, event.target.value)}>{['APPLIED','SHORTLISTED','INTERVIEW','OFFERED','SELECTED','REJECTED','WITHDRAWN','COMPLETED'].map((status) => <option key={status}>{status}</option>)}</select>
                      {pipelineErrors[application.application_id] && <small id={`status-error-${application.application_id}`} className="form-error" role="alert">{pipelineErrors[application.application_id]}</small>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="recruiter-actions">
              <h2 className="subheading">Recruiter actions</h2>
              <div className="bulk-actions">
                <button className="secondary-button" type="button" onClick={() => bulkStatus('SHORTLISTED')}>Shortlist all</button>
                <button className="secondary-button" type="button" onClick={() => bulkStatus('INTERVIEW')}>Move all to interview</button>
                <button className="secondary-button" type="button" onClick={() => bulkStatus('REJECTED')}>Reject all</button>
              </div>
              <form className="profile-form" onSubmit={(event) => {
                event.preventDefault()
                const applicationId = Number(new FormData(event.currentTarget).get('applicationId'))
                addRecruiterNote(event, applicationId)
              }}>
                <div><label htmlFor="note-application">Application</label><select id="note-application" name="applicationId" required><option value="">Select application</option>{applications.map((application) => <option key={application.application_id} value={application.application_id}>{application.first_name} {application.last_name} – {application.job_title}</option>)}</select></div>
                <div><label htmlFor="note-text">Private recruiter note</label><textarea id="note-text" name="noteText" required minLength="2" /></div>
                <button className="primary-button" type="submit">Add note</button>
              </form>
              <form className="profile-form" onSubmit={(event) => {
                event.preventDefault()
                const applicationId = Number(new FormData(event.currentTarget).get('applicationId'))
                scheduleInterview(event, applicationId)
              }}>
                <div><label htmlFor="interview-application">Application</label><select id="interview-application" name="applicationId" required><option value="">Select application</option>{applications.map((application) => <option key={application.application_id} value={application.application_id}>{application.first_name} {application.last_name} – {application.job_title}</option>)}</select></div>
                <div><label htmlFor="interview-time">Scheduled at</label><input id="interview-time" name="scheduledAt" type="datetime-local" required /></div>
                <div><label htmlFor="interview-duration">Duration (minutes)</label><input id="interview-duration" name="durationMinutes" type="number" min="15" defaultValue="60" required /></div>
                <div><label htmlFor="interview-url">Meeting URL</label><input id="interview-url" name="meetingUrl" type="url" autoComplete="url" /></div>
                <div><label htmlFor="interview-notes">Notes</label><textarea id="interview-notes" name="notes" /></div>
                <button className="primary-button" type="submit">Schedule interview</button>
              </form>
            </div>
            <h2 className="subheading">Candidate directory</h2>
            <div className="candidate-grid">{candidates.map((candidate) => <article className="candidate-card" key={candidate.candidate_id}><div className="candidate-avatar" aria-hidden="true">{candidate.first_name[0]}{candidate.last_name[0]}</div><div><h3>{candidate.first_name} {candidate.last_name}</h3><p>{candidate.current_job_title || 'Candidate'} · {candidate.city}</p><p>{candidate.highest_qualification || 'Qualification not provided'} · {candidate.total_experience} yrs</p></div></article>)}</div>
          </section>
        )}

        {role === 'ADMIN' && view === 'admin' && (
          <section className="workspace" aria-labelledby="admin-heading">
            <p className="eyebrow">System administration</p><h1 id="admin-heading">Admin overview</h1>
            <div className="stats-strip admin-stats">
              {Object.entries(admin.stats).map(([key, value]) => <div key={key}><strong>{value}</strong><span>{key.replace(/([A-Z])/g, ' $1')}</span></div>)}
            </div>
            <h2 className="subheading">Users by role</h2>
            <div className="role-grid">{admin.roles.map((item) => <article key={item.role_name}><strong>{item.count}</strong><span>{item.role_name}</span></article>)}</div>
            <h2 className="subheading">User role management</h2>
            <div className="table-wrap" tabIndex="0" role="region" aria-label="User role management table">
              <table>
                <caption className="sr-only">User account roles</caption>
                <thead><tr><th scope="col">User</th><th scope="col">Email</th><th scope="col">Role</th></tr></thead>
                <tbody>{adminUsers.map((user) => <tr key={user.user_id}><th scope="row">{user.full_name}</th><td>{user.email}</td><td><label className="sr-only" htmlFor={`role-${user.user_id}`}>Role for {user.full_name}</label><select id={`role-${user.user_id}`} value={user.role_name} onChange={(event) => updateAdminRole(user.user_id, event.target.value)}>{['CANDIDATE','EMPLOYER','RECRUITER','CONSULTANT','ADMIN'].map((roleName) => <option key={roleName}>{roleName}</option>)}</select></td></tr>)}</tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-mark" aria-hidden="true">T</span>
          <div><strong>Talentra</strong><span>Work that matches your ambition.</span></div>
        </div>
        <p>Connecting candidates, employers, and recruiters.</p>
        <span>© 2026 Talentra</span>
      </footer>

      {activeJob && (
        <dialog ref={dialogRef} className="modal-panel" aria-labelledby="job-modal-title" onCancel={(event) => { event.preventDefault(); setActiveJob(null) }}>
            <button ref={closeRef} className="modal-close" type="button" aria-label="Close job details" onClick={() => setActiveJob(null)}>×</button>
            <p className="eyebrow">{activeJob.company_name}</p>            <h2 ref={dialogHeadingRef} id="job-modal-title" tabIndex="-1">{activeJob.job_title}</h2>
            <p>{activeJob.job_type} · {activeJob.city || 'Location flexible'} · {activeJob.experience_required || 0} yrs experience</p>
            <p className="salary">{formatSalary(activeJob.salary_min)}–{formatSalary(activeJob.salary_max)}</p>
            {activeJob.detailLoading ? <p role="status">Loading job details…</p> : activeJob.detailError ? (
              <p role="alert">Job details could not be loaded. <button type="button" onClick={() => openJobDetails(activeJob)}>Retry</button></p>
            ) : (
              <div className="job-description">
                <h3>About this role</h3><p>{activeJob.job_description || 'No description provided.'}</p>
                <h3>Responsibilities</h3><p>{activeJob.responsibilities || 'No responsibilities provided.'}</p>
                <h3>Requirements</h3><p>{activeJob.requirements || 'No requirements provided.'}</p>
                <h3>Benefits</h3><p>{activeJob.benefits || 'No benefits provided.'}</p>
                <h3>Skills</h3><p>{activeJob.skills || 'No skills listed.'}</p>
              </div>
            )}
            <button className="primary-button full-button" type="button" onClick={() => openApplication(activeJob)}>Apply for this job</button>
        </dialog>
      )}

      {applicationJob && (
        <dialog ref={dialogRef} className="modal-panel application-modal" aria-labelledby="application-title" onCancel={(event) => { event.preventDefault(); setApplicationJob(null) }}>
            <button ref={closeRef} className="modal-close" type="button" aria-label="Close application" onClick={() => setApplicationJob(null)}>×</button>
            <p className="eyebrow">{applicationJob.company_name}</p><h2 ref={dialogHeadingRef} id="application-title" tabIndex="-1">Apply for {applicationJob.job_title}</h2>
            <form className="application-form" onSubmit={submitApplication} aria-describedby={applicationError ? 'application-error' : undefined}>
              {applicationError && <p id="application-error" className="form-error" role="alert">{applicationError}</p>}
              <div><label htmlFor="application-resume-url">Resume link *</label><input id="application-resume-url" name="resumeUrl" type="url" required autoComplete="url" placeholder="https://..." defaultValue={resumeData.profile.resume_link || ''} /></div>
              <div><label htmlFor="cover-letter">Why are you a good fit? *</label><textarea id="cover-letter" name="coverLetter" required minLength="20" maxLength="3000" rows="6" aria-invalid={Boolean(coverError)} aria-describedby={coverError ? 'cover-help cover-error' : 'cover-help'} /><small id="cover-help">Minimum 20 characters.</small>{coverError && <small id="cover-error" className="form-error" role="alert">{coverError}</small>}</div>
              <div className="consent-row"><input id="application-consent" name="consent" type="checkbox" required /><label htmlFor="application-consent">I confirm this information is accurate and consent to its use for this application.</label></div>
              <button className="primary-button full-button" type="submit" disabled={submittingApplication}>{submittingApplication ? 'Submitting...' : 'Submit application'}</button>
            </form>
        </dialog>
      )}

      {showAuth && (
        <dialog ref={dialogRef} className="modal-panel auth-modal" aria-labelledby="auth-heading" onCancel={(event) => { event.preventDefault(); setShowAuth(false) }}>
            <button ref={closeRef} className="modal-close" type="button" aria-label="Close sign-in" onClick={() => setShowAuth(false)}>×</button>
              <p className="eyebrow">Welcome</p>
              <h2 id="auth-heading">{authMode === 'login' ? 'Sign in to Talentra' : authMode === 'register' ? 'Create an account' : authMode === 'reset-request' ? 'Reset your password' : 'Set a new password'}</h2>
              {authError && <p id="auth-error" className="form-error" role="alert">{authError}</p>}
              {authMode === 'reset-request' ? (
                <form className="auth-form" onSubmit={requestPasswordReset}>
                  <label htmlFor="reset-email">Email *</label><input id="reset-email" name="email" type="email" required autoComplete="email" aria-invalid={Boolean(authError)} aria-describedby={authError ? 'auth-error' : undefined} />
                  <button className="primary-button full-button" type="submit">Send reset instructions</button>
                </form>
              ) : authMode === 'reset-complete' ? (
                <form className="auth-form" onSubmit={completePasswordReset}>
                  <label htmlFor="reset-token">Reset token *</label><input id="reset-token" name="token" required defaultValue={resetToken} />
                  <label htmlFor="reset-password">New password *</label><input id="reset-password" name="password" type={showPassword ? 'text' : 'password'} required minLength="8" autoComplete="new-password" aria-describedby="password-help" /><small id="password-help">Use at least 8 characters.</small>
                  <button className="secondary-button" type="button" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide password' : 'Show password'}</button>
                  <button className="primary-button full-button" type="submit">Update password</button>
                </form>
              ) : (
                <form className="auth-form" onSubmit={authenticate}>
                  {authMode === 'register' && <>
                    <label htmlFor="full-name">Full name *</label><input id="full-name" name="fullName" required autoComplete="name" />
                    <label htmlFor="register-city">City</label><input id="register-city" name="city" autoComplete="address-level2" />
                    <label htmlFor="register-role">Role *</label><select id="register-role" name="roleName" defaultValue="CANDIDATE"><option>CANDIDATE</option><option>EMPLOYER</option><option>RECRUITER</option><option>CONSULTANT</option></select>
                  </>}
                  <label htmlFor="email">Email *</label><input id="email" name="email" type="email" required autoComplete="email" aria-invalid={Boolean(authError)} aria-describedby={authError ? 'auth-error' : undefined} />
                  <label htmlFor="password">Password *</label><input id="password" name="password" type={showPassword ? 'text' : 'password'} required minLength="8" aria-describedby="password-help" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} /><small id="password-help">Use at least 8 characters.</small>
                  <button className="secondary-button" type="button" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide password' : 'Show password'}</button>
                  <button className="primary-button full-button" type="submit">{authMode === 'login' ? 'Sign in' : 'Create account'}</button>
                </form>
              )}
              {authMode === 'login' && <div className="demo-logins"><p>Quick demo sign-in</p>{demoAccounts.map((account) => <button type="button" key={account.email} onClick={() => demoLogin(account)}>{account.label}</button>)}</div>}
              {authMode === 'login' && <button className="text-button" type="button" onClick={() => { setAuthMode('reset-request'); setAuthError('') }}>Forgot password?</button>}
              <button className="text-button" type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError('') }}>{authMode === 'login' ? 'Create an account' : 'Already have an account? Sign in'}</button>
        </dialog>
      )}
    </>
  )
}

export default App
