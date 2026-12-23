# Talentra API

The API runs on port `4000`. All JSON endpoints use `application/json`.

## Public endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Database and service health |
| GET | `/api/stats` | Public platform counts |
| GET | `/api/jobs` | Search open jobs |
| GET | `/api/search/jobs` | Elasticsearch search with MySQL fallback |
| GET | `/api/companies` | Company directory and open-role counts |
| GET | `/api/companies/:companyId` | Company overview, offices and open roles by type |
| GET | `/api/jobs/:jobId` | Individual open job details |
| GET | `/api/gigs` | Open gig requests |
| GET | `/api/roles` | Available account roles |
| GET | `/api/docs` | Swagger UI |

## Authentication

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/register` | Create candidate, employer, recruiter, or consultant account |
| POST | `/api/auth/refresh` | Rotate refresh token and issue access token |
| POST | `/api/auth/logout` | Revoke refresh session |
| POST | `/api/auth/password-reset/request` | Create reset token and send email when SMTP is configured |
| POST | `/api/auth/password-reset/complete` | Set a new password |
| GET | `/api/auth/me` | Return authenticated account |

Access-protected endpoints require `Authorization: Bearer <access-token>`.

## Candidate endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/profile` | Get candidate profile |
| PUT | `/api/profile` | Update candidate profile |
| GET | `/api/resume` | Get resume versions |
| POST | `/api/resume` | Save resume link |
| POST | `/api/resume/upload` | Upload PDF, DOC, or DOCX resume |
| GET | `/api/saved` | List saved jobs |
| POST | `/api/saved` | Save a job |
| DELETE | `/api/saved/:jobId` | Remove a saved job |
| POST | `/api/applications` | Submit application |
| PATCH | `/api/applications/:applicationId/withdraw` | Withdraw application |
| GET | `/api/applications/:applicationId/timeline` | Get dated status events for the candidate’s application |
| GET | `/api/career-roadmap?jobId=<id>` | Compare a target job’s skills with the candidate profile and return learning steps |
| GET | `/api/candidates/:candidateId/matches` | Calculate candidate-job matches |
| POST | `/api/gigs/:gigId/applications` | Apply for a gig |

## Recruiter and employer endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/jobs` | Publish a job |
| GET | `/api/candidates` | Browse candidate directory |
| GET | `/api/recruiter/dashboard` | Recruiter application-stage counts and assigned jobs |
| GET | `/api/applications` | Browse applications |
| PATCH | `/api/applications/:applicationId/status` | Update application status |
| POST | `/api/recruiter/applications/:applicationId/notes` | Add private note |
| POST | `/api/recruiter/applications/:applicationId/interviews` | Schedule interview |
| PATCH | `/api/recruiter/applications/bulk-status` | Update several applications |

## Consultant, billing, and administration

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/consultant/sourcing` | List assigned sourcing requests |
| POST | `/api/consultant/sourcing/:sourcingId/shortlist` | Shortlist candidate |
| GET | `/api/wallet` | Get wallet balance and ledger |
| GET | `/api/subscriptions` | Get plans and assignments |
| POST | `/api/subscriptions` | Activate a plan |
| POST | `/api/payments/create-order` | Create Stripe or demo payment order |
| POST | `/api/payments/webhook` | Process verified Stripe or demo webhook |
| GET | `/api/admin/overview` | Administration statistics |
| GET | `/api/admin/users` | List users |
| PATCH | `/api/admin/users/:userId/role` | Change user role |
| GET | `/api/metrics` | Runtime metrics |

## Errors

Errors use a JSON body with an `error` field. Validation errors return `400`, authentication errors return `401`, authorization errors return `403`, missing resources return `404`, conflicts return `409`, and server failures return `500`.
