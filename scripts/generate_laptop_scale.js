import mysql from 'mysql2/promise'

const args = Object.fromEntries(
  process.argv.slice(2)
    .filter((arg) => arg.startsWith('--'))
    .map((arg) => {
      const [key, value = 'true'] = arg.slice(2).split('=')
      return [key, value]
    }),
)

const isTarget = args.target === 'true'
const candidates = Number(args.candidates || (isTarget ? 1000000 : 10000))
const jobs = Number(args.jobs || (isTarget ? 100000 : 1000))
const applications = Number(args.applications || (isTarget ? 5000000 : 50000))
const batchSize = Math.min(1000, Number(args.batch || 1000))

if (!Number.isInteger(candidates) || !Number.isInteger(jobs) || !Number.isInteger(applications)) {
  throw new Error('Candidate, job, and application counts must be integers')
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'job_portal',
  multipleStatements: false,
  connectionLimit: 4,
})

async function bulkInsert(sql, rows) {
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    await pool.query(sql, [rows.slice(offset, offset + batchSize)])
  }
}

async function insertCandidates(count) {
  console.log(`Generating ${count.toLocaleString()} candidates...`)
  let firstUserId
  let firstCandidateId
  let generatedUsers = 0

  for (let start = 1; start <= count; start += batchSize) {
    const size = Math.min(batchSize, count - start + 1)
    const users = []
    for (let i = 0; i < size; i++) {
      const number = start + i
      users.push([
        `scale.candidate.${number}@example.com`,
        `Synthetic Candidate ${number}`,
        'CANDIDATE',
        'scale-only-not-a-password',
      ])
    }

    const [userResult] = await pool.query(
      'INSERT INTO users(email, full_name, role_name, password_hash) VALUES ?',
      [users],
    )
    if (firstUserId === undefined) firstUserId = Number(userResult.insertId)

    const candidateRows = users.map((_, index) => [
      firstUserId + generatedUsers + index,
      `Candidate`,
      `Scale${firstUserId + generatedUsers + index}`,
      index % 2 === 0 ? 'female' : 'male',
      index % 2 === 0 ? 'Chennai' : 'Bengaluru',
      '2026-01-01',
    ])
    const [candidateResult] = await pool.query(
      `INSERT INTO candidates
       (user_id, first_name, last_name, gender, city, registration_date)
       VALUES ?`,
      [candidateRows],
    )
    if (firstCandidateId === undefined) firstCandidateId = Number(candidateResult.insertId)

    const profileRows = candidateRows.map((candidateRow, index) => [
      firstCandidateId + generatedUsers + index,
      'Synthetic Qualification',
      String((index % 12) / 2),
      'Synthetic Role',
      600000 + (index % 20) * 50000,
      null,
    ])
    await pool.query(
      `INSERT INTO candidate_profiles
       (candidate_id, highest_qualification, total_experience, current_job_title,
        expected_salary, resume_link)
       VALUES ?`,
      [profileRows],
    )

    generatedUsers += size
  }

  return { firstCandidateId, candidateCount: count }
}

async function insertJobs(count) {
  console.log(`Generating ${count.toLocaleString()} job requirements...`)
  const [[organisation]] = await pool.query(
    'SELECT organisation_id FROM organisations ORDER BY organisation_id LIMIT 1',
  )
  const [[company]] = await pool.query(
    'SELECT company_id FROM companies ORDER BY company_id LIMIT 1',
  )
  const [[recruiter]] = await pool.query(
    'SELECT recruiter_id FROM recruiters ORDER BY recruiter_id LIMIT 1',
  )
  const [[category]] = await pool.query(
    'SELECT category_id FROM job_categories ORDER BY category_id LIMIT 1',
  )
  let firstJobId

  for (let start = 1; start <= count; start += batchSize) {
    const size = Math.min(batchSize, count - start + 1)
    const rows = []
    for (let i = 0; i < size; i++) {
      const number = start + i
      const minimum = 500000 + (number % 20) * 50000
      rows.push([
        organisation.organisation_id,
        company.company_id,
        recruiter.recruiter_id,
        category.category_id,
        `Synthetic Role ${number}`,
        number % 4 === 0 ? 'Contract' : 'Full-time',
        number % 8,
        minimum,
        minimum + 400000,
        '2026-01-01',
        'OPEN',
        number % 3 === 0,
      ])
    }
    const [result] = await pool.query(
      `INSERT INTO job_postings
       (organisation_id, company_id, recruiter_id, category_id, job_title, job_type,
        experience_required, salary_min, salary_max, posted_date, availability_status,
        consultant_allowed)
       VALUES ?`,
      [rows],
    )
    if (firstJobId === undefined) firstJobId = Number(result.insertId)
  }

  return { firstJobId, jobCount: count }
}

async function insertApplications(count, candidateInfo, jobInfo) {
  console.log(`Generating ${count.toLocaleString()} applications...`)
  const statuses = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'SELECTED', 'REJECTED']

  for (let start = 0; start < count; start += batchSize) {
    const size = Math.min(batchSize, count - start)
    const rows = []
    for (let i = 0; i < size; i++) {
      const candidateOffset = Math.floor(Math.random() * candidateInfo.candidateCount)
      const jobOffset = Math.floor(Math.random() * jobInfo.jobCount)
      rows.push([
        candidateInfo.firstCandidateId + candidateOffset,
        jobInfo.firstJobId + jobOffset,
        statuses[(start + i) % statuses.length],
      ])
    }
    await pool.query(
      'INSERT IGNORE INTO applications(candidate_id, job_id, status) VALUES ?',
      [rows],
    )
  }
}

async function clearPreviousSyntheticData() {
  await pool.query('DELETE FROM candidate_job_matches')
  await pool.query(
    `DELETE FROM applications
     WHERE candidate_id IN (
       SELECT candidate_id FROM candidates
       WHERE user_id IN (
         SELECT user_id FROM users WHERE email LIKE 'scale.candidate.%@example.com'
       )
     ) OR job_id IN (
       SELECT job_id FROM job_postings WHERE job_title LIKE 'Synthetic Role %'
     )`,
  )
  await pool.query(
    `DELETE FROM candidate_profiles
     WHERE candidate_id IN (
       SELECT candidate_id FROM candidates
       WHERE user_id IN (
         SELECT user_id FROM users WHERE email LIKE 'scale.candidate.%@example.com'
       )
     )`,
  )
  await pool.query(
    `DELETE FROM candidates
     WHERE user_id IN (
       SELECT user_id FROM users WHERE email LIKE 'scale.candidate.%@example.com'
     )`,
  )
  await pool.query(
    `DELETE FROM job_skills
     WHERE job_id IN (
       SELECT job_id FROM job_postings WHERE job_title LIKE 'Synthetic Role %'
     )`,
  )
  await pool.query(
    `DELETE FROM job_postings WHERE job_title LIKE 'Synthetic Role %'`,
  )
  await pool.query(
    `DELETE FROM users WHERE email LIKE 'scale.candidate.%@example.com'`,
  )
}

async function main() {
  await pool.query('SELECT 1')
  await clearPreviousSyntheticData()
  const candidateInfo = await insertCandidates(candidates)
  const jobInfo = await insertJobs(jobs)
  await insertApplications(applications, candidateInfo, jobInfo)

  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM candidates) AS candidates,
       (SELECT COUNT(*) FROM job_postings) AS jobs,
       (SELECT COUNT(*) FROM applications) AS applications`,
  )

  console.log('Laptop-scale generation complete:')
  console.log(counts)
  await pool.end()
}

main().catch((error) => {
  console.error(error)
  pool.end()
  process.exitCode = 1
})
