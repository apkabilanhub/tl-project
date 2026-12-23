# Database Migration Strategy

The repository currently uses `sql/01_schema.sql` and `sql/02_seed.sql` for clean installation. For production rollout, use versioned migrations rather than applying the full schema repeatedly.

## Migration rules

1. Every schema change gets a numbered forward migration.
2. Migrations are immutable after deployment.
3. Destructive changes use an expand-and-contract sequence.
4. Seed data is separated from schema migration.
5. Backward-compatible application changes deploy before database removals.
6. A rollback or restore plan is recorded for every production migration.

## Recommended tool

Use Flyway or Liquibase with a dedicated migration service account. The migration tool should:

- Acquire a lock before applying migrations.
- Validate checksums.
- Record applied versions.
- Run in a transaction when the database engine supports it.
- Reject unknown or modified migration files.

## Rollout sequence

1. Create a database backup.
2. Apply forward migrations.
3. Deploy the compatible application version.
4. Run smoke tests.
5. Observe metrics and error rates.
6. Remove old columns or tables only after the compatibility window ends.

## Local development

For a clean local database:

```bash
mysql -e "DROP DATABASE IF EXISTS job_portal;"
mysql < sql/01_schema.sql
mysql < sql/02_seed.sql
```

## Existing local databases

The matching procedure update is in `sql/03_matching_procedures.sql`. Demo data updates are in `sql/04_demo_job_details.sql` and `sql/05_company_profiles.sql`. The current seed includes the demo updates for clean installations. Apply the relevant forward scripts to an existing database after reviewing the affected records.

Company offices, job types, application history and candidate skills use existing tables. Career roadmap checklist progress is stored in the browser.
