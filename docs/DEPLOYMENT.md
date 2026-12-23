# Production Deployment

## Required services

- MySQL 9
- Redis 7 for caching
- Node.js 24 API
- Nginx frontend container
- SMTP provider for password reset email
- Stripe account for real payments

## Environment

Copy `frontend/.env.example` to `frontend/.env`, then replace every development secret.

Required production settings:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`
- `JWT_SECRET` and `REFRESH_TOKEN_SECRET`
- `CORS_ORIGINS`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`

Use a secret manager rather than committing `.env` files.

## Container deployment

Build and run the complete stack:

```bash
docker compose up --build
```

The frontend is served by Nginx on `http://localhost:5173`. Nginx proxies `/api` and `/uploads` to the API container.

For a production host:

1. Terminate TLS at a load balancer or reverse proxy.
2. Use managed MySQL and Redis where possible.
3. Set `NODE_ENV=production`.
4. Configure SMTP and Stripe secrets.
5. Run database migrations before deploying a new API image.
6. Use a rolling deployment with health checks on `/api/health`.

## Database backup

Create a daily logical backup and test restoration monthly:

```bash
mysqldump --single-transaction --routines --triggers job_portal > job_portal.sql
```

Store encrypted backups outside the application host and retain restore evidence.

## Monitoring

- Monitor `/api/health` and `/api/metrics`.
- Alert on database failures, elevated `5xx` responses, payment webhook failures, and queue latency.
- Export Pino logs to a centralized log service.
- Add tracing for API requests and database queries.

## Portal feature deployment

Deploy the API and frontend together for company profiles, application timelines, the recruiter dashboard and career roadmaps. The API uses the existing MySQL tables. For existing demo databases, review `sql/05_company_profiles.sql` to populate missing demo company overviews. See [migration guidance](MIGRATION.md).

The standard local development UI runs on the Vite port shown in the terminal. The API defaults to port 4000.
