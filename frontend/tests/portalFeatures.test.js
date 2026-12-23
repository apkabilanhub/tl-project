import { describe, expect, it } from 'vitest'
import { buildTimeline, buildRoadmap } from '../portalFeatures.js'

describe('application timeline', () => {
  it('includes the initial application and collapses duplicate status entries', () => {
    expect(buildTimeline({ application_date: 'day 1' }, [
      { new_status: 'APPLIED', changed_at: 'day 1' },
      { new_status: 'INTERVIEW', changed_at: 'day 2' },
      { new_status: 'INTERVIEW', changed_at: 'day 2' },
      { new_status: 'OFFERED', changed_at: 'day 3' },
    ])).toEqual([
      { status: 'APPLIED', at: 'day 1' },
      { status: 'INTERVIEW', at: 'day 2' },
      { status: 'OFFERED', at: 'day 3' },
    ])
  })
})

describe('career roadmap', () => {
  it('compares skills without case sensitivity and creates steps for gaps', () => {
    const plan = buildRoadmap({ job_title: 'Analyst' }, ['SQL', 'Python'], ['sql'])
    expect(plan.matched).toEqual(['SQL'])
    expect(plan.missing).toEqual(['Python'])
    expect(plan.steps.some((step) => step.title === 'Practice Python')).toBe(true)
  })
  it('provides a plan when no skills are listed', () => {
    const plan = buildRoadmap({ job_title: 'Associate' }, [], [])
    expect(plan.missing).toEqual([])
    expect(plan.steps.length).toBeGreaterThan(0)
  })
})
