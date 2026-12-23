# Talentra and Recruitment Database

This project provides a MySQL database for candidate, employer, recruiter, job application, gig, wallet, subscription, device, consultant sourcing, security, and audit workflows.

## Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Interface | React 19, JavaScript, HTML and CSS | Responsive English-language portal |
| Development | Vite | Local development and production builds |
| API | Node.js and Express | REST endpoints and application workflows |
| Data | MySQL 9 | Jobs, companies, applications and matching |
| Caching | Redis, optional | Cache repeated job searches |
| Search | Elasticsearch, optional | Full-text search endpoint |
| Live updates | Socket.IO | Notifications |
| Files and email | Multer, PDF Parse, Mammoth and Nodemailer | Resume processing and email delivery |
| Payments | Stripe or demo payments | Payment orders and webhooks |
| Operations | Pino, Swagger UI, Docker Compose and Nginx | Logs, API reference and deployment |
| Validation | Vitest, React Testing Library, Supertest, Oxlint and SQL tests | UI, API and database checks |
| Automation | GitHub Actions | Build and test workflow |

MySQL is the primary data store. Redis, Elasticsearch, SMTP and Stripe depend on configuration.

## Requirements

- MySQL 9 or a compatible MySQL server
- MySQL command-line client
- Node.js 24 and npm for the API and frontend

## Clean installation

From the project directory:

```bash
mysql -e "DROP DATABASE IF EXISTS job_portal;"
mysql < sql/01_schema.sql
mysql < sql/02_seed.sql
```

## Automated test suite

Run all tests from a clean database:

```bash
chmod +x tests/run_all_tests.sh
tests/run_all_tests.sh
```

The runner creates the schema, loads demonstration data, and executes tests in numerical order.

## Test coverage

The suite covers schema structure, all module CRUD workflows, foreign keys, negative operations, data integrity, security and audit constraints, end-to-end workflows, and `EXPLAIN` plans on the demonstration dataset.

## 20-cycle quality assurance

Run the separate 20-cycle QA suite:

```bash
chmod +x qa_cycles/run_20_cycles.sh
qa_cycles/run_20_cycles.sh
```

The suite includes a 5,000-row temporary synthetic data cycle for query-plan validation. It does not claim million-record performance.

## Performance scope

Performance tests execute against the small demonstration dataset only. Full scale testing is not claimed. An optional larger synthetic dataset script is available at `sql/scale_testing.sql`.

## Candidate-job matching

The database includes TF-IDF cosine skill similarity and weighted candidate ranking. Open jobs are ranked for each candidate using:

- 40% skill similarity
- 25% experience
- 15% education
- 10% location
- 10% salary

The candidate matches endpoint refreshes that candidate’s results. Run `CALL refresh_candidate_job_matches();` to refresh all stored matches after changes to skills or open jobs. Results are stored in `candidate_job_matches`.

## React frontend

The `frontend/` directory contains a React job portal that connects to MySQL through an Express API.

```bash
mysql < sql/01_schema.sql
mysql < sql/02_seed.sql

cd frontend
npm ci
npm run server
# In a second terminal, from frontend/
npm run dev
```

The API runs at `http://localhost:4000` and the frontend runs at the Vite URL shown in the terminal.

## Company profiles and career tools

- Company profiles open from the company name or profile link. They show office locations, open roles by type and the company’s jobs.
- Candidates can expand an application timeline to review dated status changes.
- Recruiters can open the dashboard to see application stages and counts for their assigned jobs.
- Candidates can build a career roadmap for a target job. It compares listed skills with the candidate profile and tracks learning steps in the current browser.
- Demo companies do not have official websites. The directory links to their internal profiles. Companies with a configured website also show a website link.

## Completed platform workflow

- Candidate profiles, resume uploads, saved jobs, applications, and matching
- Employer and recruiter job posting, pipeline, notes, interviews, and bulk status
- Gig applications and consultant sourcing
- Wallet, subscription, Stripe/demo payment, and webhook processing
- Password reset, refresh-token rotation, role management, and Socket.IO notifications
- Production Nginx frontend container and Docker Compose stack
- CI validation for lint, tests, build, dependency audit, and container builds

## User experience upgrades

- Mobile-first navigation with a dedicated menu toggle
- Installable PWA with offline page caching
- Light and dark themes
- English interface
- Loading skeletons and accessible status announcements
- Local profile draft autosave
- Resume upload progress feedback
- Notification center
- Keyboard shortcuts: `/` for search, `N` for notifications, `T` for theme, and `?` for help

See [API documentation](docs/API.md), [production deployment](docs/DEPLOYMENT.md), and [database migration strategy](docs/MIGRATION.md).

## Production upgrade foundations

- JWT access tokens use a 15-minute lifetime and refresh sessions use a 7-day lifetime.
- Login and API endpoints use rate limiting.
- Helmet headers and explicit CORS origins are enabled.
- Redis caching is used when `REDIS_URL` is configured; the API falls back to direct MySQL queries.
- Resume uploads accept PDF, DOC, and DOCX files up to 5 MB.
- Swagger API documentation is available at `http://localhost:4000/api/docs/`.
- Structured Pino request logs and `/api/metrics` are included for administration.
- Docker Compose starts MySQL, Redis, the API, and the Vite frontend.
- Copy `frontend/.env.example` to `frontend/.env` and replace development secrets before deployment.

## Talentra hackathon laptop-scale seed

Generate a smoke dataset:

```bash
node scripts/generate_laptop_scale.js --candidates=1000 --jobs=1000 --applications=5000
```

Generate the docket target on a large MySQL instance:

```bash
node scripts/generate_laptop_scale.js --target --batch=1000
```

The target mode requests 1 million candidates, 100 thousand jobs, and 5 million applications. It is not loaded automatically by the test runner.

## Normal 500-job dataset

Replace the current job dataset with 500 normal demonstration jobs distributed randomly but evenly across 12 demo companies:

```bash
node scripts/generate_normal_jobs.js 500
```

The generator removes existing job workflow records, replaces company metadata with normal demo names, and creates 500 open jobs. It assigns 41 or 42 jobs to each company.


## Diagram

![Entity relationship diagram for the job portal database](ER_Diagram.png)

The diagram shows the relationships between companies, recruiters, candidates, jobs, applications, interviews, offers, and hires.
