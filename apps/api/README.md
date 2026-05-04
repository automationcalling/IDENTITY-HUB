# AuthCore API

NestJS backend for AuthCore user management. It validates Keycloak JWT access tokens, manages users and realm roles through the Keycloak Admin API, and exposes protected RBAC sample endpoints.

## Run locally

```bash
npm install
cp .env.example .env
npm run start:dev
```

Default service URL:

- API base: `http://localhost:3001/v1`
- Swagger UI: `http://localhost:3001/docs`
- Metrics: `http://localhost:3001/metrics`

## Swagger

Swagger is exposed at `/docs` outside the `/v1` API prefix. Click **Authorize** and paste a Keycloak access token to call protected endpoints.

## Useful scripts

```bash
npm run build
npm run lint
npm run test:e2e
```

## Main endpoint groups

- `GET /v1/users/me` — current user profile summary
- `/v1/users` — admin user management
- `/v1/access/roles` — admin role creation/listing
- `/v1/access/protected-endpoints` — admin protected service mapping
- `/v1/samples/profile-data` — requires `sample:profile-data`
- `/v1/samples/admin-report` — requires `sample:admin-report`
