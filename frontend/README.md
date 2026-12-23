# Talentra frontend

The portal uses React, JavaScript, CSS and Vite. It calls the Express API and uses Socket.IO for notifications.

## Local development

From the project root, initialize MySQL with the schema and seed as described in the [main README](../README.md). Then run the API and UI in separate terminals.

```bash
cd frontend
npm ci
npm run server
```

```bash
cd frontend
npm run dev
```

Vite proxies API requests to the local API. Run `npm run build` for the production bundle and `npm test` for the test suite. API tests require a configured MySQL database.

## Portal views

- Company profiles show offices, open roles by type and company jobs.
- Candidates can view application timelines and build a career roadmap from a target job’s listed skills.
- Recruiters can view their dashboard and open the application pipeline.
- Roadmap checklist progress is saved in the current browser.
