# AuthCore (identity-hub)

Demo implementation of the **AuthCore** PRD: Keycloak (OIDC + PKCE), a NestJS **User Management API**, and a **React** SPA. The browser talks to Keycloak for tokens and to the API with `Authorization: Bearer`.

## Repo layout

| Path | Description |
|------|----------------|
| `apps/api` | NestJS service — `/v1/users`, JWT validation (JWKS), Keycloak Admin API |
| `apps/web` | React (Vite) — OIDC via `oidc-client-ts`, dashboard + admin users UI |
| `docker-compose.yml` | Local Keycloak (`start-dev`) backed by PostgreSQL |

## Prerequisites

- Node 20+
- Docker (for Keycloak)

## 1. Start Keycloak + PostgreSQL

From the repo root:

```bash
docker compose up -d keycloak
```

Compose starts a Postgres database service named **`keycloak-db`** first. The database is **`keycloak`**, the schema is **`keycloak`**, and the initialization script [`infra/postgres/init-keycloak.sql`](infra/postgres/init-keycloak.sql) creates that schema. Keycloak then runs its own migrations into that schema and persists data in the Docker volume **`keycloak_db_data`**.

Wait for `http://localhost:8080` to respond. On first start against an empty Postgres volume, compose imports [`infra/keycloak/authcore-realm.json`](infra/keycloak/authcore-realm.json), which creates realm **`authcore`**, client **`authcore-web`**, realm roles, **`redirectUris`**, and **`webOrigins`** for `http://localhost:5173` so the React app’s OIDC metadata and token calls are not blocked by CORS.

Sign in to the admin console as **`admin` / `admin`** (from compose bootstrap credentials).

If you already had a manually created **`authcore`** client **without** Web origins, the SPA will fail CORS when loading `/.well-known/openid-configuration`. Fix it in Keycloak: **Clients → `authcore-web` → Settings → Web origins** → add **`http://localhost:5173`** (and save).

To apply the bundled realm import from scratch, remove the persisted Postgres volume and recreate the stack:

```bash
docker compose down -v
docker compose up -d keycloak
```

Realm imports run only against an empty Keycloak database. Using `down -v` deletes the local Keycloak Postgres data, so keep it only for resets.

## 2. Configure Keycloak (once)

1. Create realm **`authcore`** (Create realm).
2. Under **Realm roles**, add **`admin`** and **`user`**.
3. **Clients → Create client**
   - Client ID: **`authcore-web`**
   - Client authentication: **Off** (public client)
   - Authentication flow: **Standard flow** enabled
   - Valid redirect URIs: **`http://localhost:5173/*`**
   - Web origins: **`http://localhost:5173`**
   - Advanced → Proof Key for Code Exchange Code Challenge Method: **S256**
4. **Users** → Create a user you will log in with → **Role mapping** → Assign **`admin`** (and optionally **`user`**) so you can call admin APIs and open the Users page.

Identity tokens must include **realm roles**. Ensure **default** client scopes (or a dedicated scope) map realm roles into access tokens (typically via the built-in **roles** scope / audience).

## 3. API (NestJS)

```bash
cd apps/api
cp .env.example .env
npm install
npm run start:dev
```

Serves:

- `http://localhost:3001/v1/users` — user CRUD (JWT + realm roles)
- `http://localhost:3001/docs` — Swagger UI for API exploration
- `http://localhost:3001/metrics` — Prometheus text (no `/v1` prefix)

## 4. Web app (React)

```bash
cd apps/web
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:5173`, **Login with Keycloak**, complete OIDC callback, then **Dashboard** / **Users** (admin only).

## API quick reference

All JSON APIs are under **`/v1`**. Send **`Authorization: Bearer &lt;access_token&gt;`** from Keycloak.

Open **`http://localhost:3001/docs`** for Swagger UI. Use **Authorize** and paste a Keycloak access token to call protected endpoints from the browser.

| Method | Path | Notes |
|--------|------|--------|
| GET | `/v1/users/me` | Current user summary |
| POST | `/v1/users` | Create user — **`admin`** |
| GET | `/v1/users` | List users — **`admin`**; each row includes **`realmRoles`** |
| GET | `/v1/users/:id` | **`admin`** or **self** (`sub`) |
| PATCH | `/v1/users/:id` | **`admin`** or **self** |
| DELETE | `/v1/users/:id` | **`admin`** |
| POST | `/v1/users/:id/roles` | Body `{ "roles": ["admin","user","sample:profile-data","sample:admin-report"] }` — **`admin`**; syncs checkbox access for platform and service roles |
| GET | `/v1/access/roles` | List managed realm roles — **`admin`** |
| POST | `/v1/access/roles` | Create managed realm role, e.g. `{ "name": "app:billing-reviewer" }` — **`admin`** |
| GET | `/v1/access/protected-endpoints` | List configured protected endpoint-to-role mappings — **`admin`** |
| GET | `/v1/samples/profile-data` | Protected sample — requires `sample:profile-data` |
| GET | `/v1/samples/admin-report` | Protected sample — requires `sample:admin-report` |

Errors align with the PRD where applicable (`401`, `403`, `409`, `503`).

If you already have a persisted Keycloak database from before the sample service roles were added, either add `sample:profile-data` and `sample:admin-report` as realm roles in Keycloak or reset local data with `docker compose down -v` and start Keycloak again.

## Scripts

| Command | Where |
|---------|--------|
| `npm run start:dev` | `apps/api` — API watch mode |
| `npm run build` | `apps/api` — compile |
| `npm run test:e2e` | `apps/api` — smoke e2e |
| `npm run dev` | `apps/web` — Vite dev server |
| `npm run build` | `apps/web` — production bundle |

## Further reading

- Product requirements: [`tech-docs/prd.md`](tech-docs/prd.md)
- Task checklist: [`tech-docs/tasks.md`](tech-docs/tasks.md)
