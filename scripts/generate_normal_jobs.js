import mysql from 'mysql2/promise'

const count = Number(process.argv[2] || 500)
if (!Number.isInteger(count) || count < 1) {
  throw new Error('Job count must be a positive integer')
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'job_portal',
  connectionLimit: 4,
})

const normalCompanies = [
  ['Acme Analytics', 'Analytics', 2018, null, 'A data-focused company helping teams turn information into better decisions.'],
  ['Nova Systems', 'Information Technology', 2012, null, 'A technology partner delivering dependable software and cloud services.'],
  ['PeopleFirst', 'Human Resources', 2016, null, 'A people-focused organisation supporting talent and workplace development.'],
  ['CloudNine Labs', 'Information Technology', 2019, null, 'A cloud engineering team building reliable digital products.'],
  ['BrightBridge Finance', 'Financial Services', 2014, null, 'A finance organisation providing practical planning and analysis services.'],
  ['PixelCraft Studio', 'Design', 2020, null, 'A creative studio designing clear and useful digital experiences.'],
  ['GreenLeaf Logistics', 'Logistics', 2015, null, 'A logistics company improving reliable movement of goods.'],
  ['MedixCare', 'Healthcare', 2013, null, 'A healthcare organisation focused on dependable patient support.'],
  ['EduNova', 'Education', 2017, null, 'An education provider creating accessible learning experiences.'],
  ['Vertex Engineering', 'Engineering', 2011, null, 'An engineering company delivering practical infrastructure and systems.'],
  ['UrbanNest Realty', 'Real Estate', 2018, null, 'A property company creating useful residential and commercial spaces.'],
  ['Northstar Works', 'Professional Services', 2016, null, 'A professional services firm helping organisations improve operations.'],
]

const jobTitles = [
  'Data Analyst',
  'Software Engineer',
  'Cloud Engineer',
  'HR Specialist',
  'Finance Analyst',
  'Product Designer',
  'Operations Specialist',
  'Quality Coordinator',
  'Security Analyst',
  'Marketing Developer',
  'Project Architect',
  'Business Consultant',
]

const jobTypes = ['Full-time', 'Hybrid', 'Remote', 'Contract']

function shuffle(values) {
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]]
  }
  return copy
}

async function clearExistingJobData() {
  await pool.query('DELETE FROM candidate_job_matches')
  await pool.query('DELETE FROM saved_job')
  await pool.query('DELETE FROM job_skills')
  await pool.query('DELETE FROM consultant_shortlists')
  await pool.query('DELETE FROM consultant_assignments')
  await pool.query('DELETE FROM sourcing_requests')
  await pool.query('DELETE FROM job_applications')
  await pool.query('DELETE FROM job_questionnaire_answer')
  await pool.query('DELETE FROM recruiter_application_note')
  await pool.query('DELETE FROM offers')
  await pool.query('DELETE FROM interview_schedule')
  await pool.query('DELETE FROM interview_feedback')
  await pool.query('DELETE FROM interviews')
  await pool.query('DELETE FROM application_status_history')
  await pool.query('DELETE FROM applications')
  await pool.query('DELETE FROM job_questionnaire')
  await pool.query('DELETE FROM job_postings')
}

async function updateNormalCompanies() {
  const [companies] = await pool.query(
    'SELECT company_id FROM companies ORDER BY company_id',
  )
  if (companies.length < normalCompanies.length) {
    throw new Error(`Expected ${normalCompanies.length} companies, found ${companies.length}`)
  }

  for (let index = 0; index < normalCompanies.length; index += 1) {
    const [name, industry, foundedYear, website, description] = normalCompanies[index]
    await pool.query(
      `UPDATE companies
       SET company_name = ?, industry = ?, founded_year = ?, website = ?, company_description = ?
       WHERE company_id = ?`,
      [name, industry, foundedYear, website, description, companies[index].company_id],
    )
  }

  const normalEmployers = [
    ['Acme Analytics', 1],
    ['Nova Systems', 2],
    ['PeopleFirst', 3],
  ]
  for (const [name, employerId] of normalEmployers) {
    await pool.query(
      'UPDATE employers SET company_name = ? WHERE employer_id = ?',
      [name, employerId],
    )
  }

  await pool.query(
    `UPDATE organisations SET organisation_name = CASE organisation_id
       WHEN 1 THEN 'Acme Analytics India'
       WHEN 2 THEN 'Nova Systems India'
       ELSE organisation_name
     END`,
  )
  await pool.query(
    `UPDATE users SET full_name = CASE user_id
       WHEN 2 THEN 'Acme Employer'
       WHEN 3 THEN 'Acme Recruiter'
       WHEN 8 THEN 'Nova Employer'
       WHEN 9 THEN 'Nova Recruiter'
       WHEN 10 THEN 'PeopleFirst Employer'
       ELSE full_name
     END`,
  )
  await pool.query(
    `UPDATE recruiters SET recruiter_name = CASE recruiter_id
       WHEN 1 THEN 'Acme Recruiter'
       WHEN 2 THEN 'Nova Recruiter'
       ELSE recruiter_name
     END`,
  )

  return companies.slice(0, normalCompanies.length).map((company) => company.company_id)
}

async function insertNormalJobs(jobCount, companyIds) {
  const [organisations] = await pool.query(
    'SELECT organisation_id FROM organisations ORDER BY organisation_id',
  )
  const [recruiters] = await pool.query(
    'SELECT recruiter_id FROM recruiters ORDER BY recruiter_id',
  )
  const [categories] = await pool.query(
    'SELECT category_id FROM job_categories ORDER BY category_id',
  )
  if (!organisations.length || !recruiters.length || !categories.length) {
    throw new Error('Organisation, recruiter, or category master data is missing')
  }

  const balancedAssignment = shuffle(
    companyIds.flatMap((companyId) => Array.from({ length: 42 }, () => companyId)),
  ).slice(0, jobCount)

  const rows = []
  for (let index = 0; index < jobCount; index += 1) {
    const title = jobTitles[index % jobTitles.length]
    const jobType = jobTypes[index % jobTypes.length]
    const minimum = 500000 + ((index * 25000) % 1000000)
    const description = `${title} supports the ${title.replace(/ (Analyst|Engineer|Specialist|Coordinator|Manager|Developer|Consultant|Architect)$/, '').toLowerCase()} team at ${normalCompanies[companyIds.indexOf(balancedAssignment[index])][0]}.`
    const responsibilities = `Plan and deliver ${title.toLowerCase()} work; collaborate with team members; review progress; document decisions and communicate outcomes.`
    const requirements = `Relevant experience for ${title.toLowerCase()}; strong communication; problem-solving skills; ability to work with cross-functional teams.`
    const benefits = 'Flexible work arrangements, learning support, health benefits, and a collaborative team environment.'
    rows.push([
      organisations[index % organisations.length].organisation_id,
      balancedAssignment[index],
      recruiters[index % recruiters.length].recruiter_id,
      categories[index % categories.length].category_id,
      `${title} ${Math.floor(index / jobTitles.length) + 1}`,
      jobType,
      index % 8,
      minimum,
      minimum + 400000,
      `2026-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 28) + 1).padStart(2, '0')}`,
      'OPEN',
      index % 3 === 0,
      description,
      responsibilities,
      requirements,
      benefits,
    ])
  }

  const batchSize = 100
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    await pool.query(
      `INSERT INTO job_postings
       (organisation_id, company_id, recruiter_id, category_id, job_title, job_type,
        experience_required, salary_min, salary_max, posted_date, availability_status,
        consultant_allowed, job_description, responsibilities, requirements, benefits)
       VALUES ?`,
      [rows.slice(offset, offset + batchSize)],
    )
  }
}

async function main() {
  await pool.query('SELECT 1')
  await clearExistingJobData()
  const companyIds = await updateNormalCompanies()
  await insertNormalJobs(count, companyIds)

  const [[result]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM job_postings WHERE availability_status = 'OPEN') AS open_jobs,
       (SELECT COUNT(*) FROM companies) AS companies,
       (SELECT COUNT(*) FROM applications) AS applications`,
  )
  console.log('Normal dataset generation complete:')
  console.log(result)
  await pool.end()
}

main().catch(async (error) => {
  console.error(error)
  await pool.end()
  process.exitCode = 1
})
