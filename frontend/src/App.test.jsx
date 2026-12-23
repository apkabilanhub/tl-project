import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (String(url).includes('/api/stats')) {
      return { ok: true, json: async () => ({ openJobs: 6, applications: 6, candidates: 3, companies: 3 }) }
    }
    if (String(url).includes('/api/gigs')) {
      return { ok: true, json: async () => [] }
    }
    if (String(url).includes('/api/companies')) {
      return { ok: true, json: async () => [] }
    }
    return { ok: true, json: async () => [] }
  }))
})

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

describe('Talentra', () => {
  it('renders the job search and sign-in controls', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /work that matches your ambition/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByRole('search')).toBeInTheDocument()
  })

  it('always uses English even with an old language preference', () => {
    localStorage.setItem('talentra-language', 'ar')
    render(<App />)
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.queryByRole('combobox', { name: /language/i })).not.toBeInTheDocument()
  })

  it('loads company jobs independently of the job search results', async () => {
    const fetchMock = vi.fn(async (url) => {
      const data = String(url).includes('companyId=7')
        ? [{ job_id: 2, job_title: 'Company role', company_name: 'Example', skills: '' }]
        : String(url).includes('/api/companies')
          ? [{ company_id: 7, company_name: 'Example', open_roles: 1 }]
          : String(url).includes('/api/stats') ? {} : []
      return { ok: true, json: async () => data }
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/companies'))
    fireEvent.click(screen.getByRole('button', { name: /companies/i }))
    fireEvent.click(await screen.findByRole('link', { name: /view 1 open role/i }))
    expect(await screen.findByRole('heading', { name: 'Company role' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/jobs?companyId=7', expect.anything())
  })

  it('loads the selected job details by ID', async () => {
    const fetchMock = vi.fn(async (url) => {
      const path = String(url)
      const data = path === '/api/jobs/12'
        ? { job_id: 12, job_title: 'Analyst', company_name: 'Example', job_description: 'Analyze sales trends.', responsibilities: 'Prepare weekly reports.' }
        : path === '/api/jobs' ? [{ job_id: 12, job_title: 'Analyst', company_name: 'Example' }]
        : path === '/api/stats' ? {} : []
      return { ok: true, json: async () => data }
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /view job/i }))
    expect(await screen.findByText('Analyze sales trends.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/jobs/12')
  })

  it('offers a company profile and hides placeholder websites', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => ({
      ok: true,
      json: async () => String(url) === '/api/companies'
        ? [{ company_id: 7, company_name: 'Example', website: 'https://example.com/test', open_roles: 2 }]
        : String(url) === '/api/stats' ? {} : [],
    })))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /companies/i }))
    expect(await screen.findByRole('link', { name: /view company profile/i })).toHaveAttribute('href', '#company/7')
    expect(screen.queryByRole('link', { name: /visit company website/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view 2 open roles/i })).toHaveAttribute('href', '#company/7')
  })
})
