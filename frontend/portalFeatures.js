export function buildTimeline(application, history) {
  const events = [{ status: 'APPLIED', at: application.application_date }]
  for (const row of history) {
    if (events.at(-1).status !== row.new_status) {
      events.push({ status: row.new_status, at: row.changed_at })
    }
  }
  return events
}

export function buildRoadmap(job, requiredSkills, candidateSkills) {
  const known = new Set(candidateSkills.map((s) => s.toLowerCase().trim()))
  const matched = requiredSkills.filter((s) => known.has(s.toLowerCase().trim()))
  const missing = requiredSkills.filter((s) => !known.has(s.toLowerCase().trim()))
  const steps = [
    { title: 'Review the role', detail: `Review the responsibilities and requirements for ${job.job_title}.` },
    ...missing.slice(0, 5).map((skill) => ({
      title: `Practice ${skill}`,
      detail: `Complete a beginner exercise in ${skill} and document what you learned in a small project.`,
    })),
    { title: 'Build a portfolio example', detail: 'Create a project that demonstrates the skills listed for this role.' },
    { title: 'Prepare your application', detail: 'Tailor your resume to the role and practice explaining your project in an interview.' },
  ]
  return { job, matched, missing, steps }
}
