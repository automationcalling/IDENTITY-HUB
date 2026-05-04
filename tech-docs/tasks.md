# AuthCore v1 — Implementation Tasks

Derived from [prd.md](./prd.md). Use this as a backlog or sprint checklist.

---

## Foundation & architecture

| ID | Task |
|----|------|
| F1 | Align repo layout with architecture: React demo app ↔ Keycloak (OIDC + PKCE); Keycloak → PostgreSQL; React app → User Management (NestJS) with Bearer JWT; PostgreSQL optional for app data. |
| F2 | Add environment/config for local, dev, and prod (Keycloak URLs, client IDs/secrets, database). |
| F3 | Document local bootstrap in README: clone, env vars, Docker Compose, service run order. |

---

## Keycloak & identity

| ID | Task |
|----|------|
| K1 | Run Keycloak via Docker backed by PostgreSQL; expose OIDC discovery and JWKS for JWT validation. |
| K1a | Create the local Keycloak PostgreSQL database/schema initialization script and persistent Docker volume. |
| K2 | Create realm and a public OAuth2/OIDC client for Authorization Code flow with PKCE; configure redirect URIs and web origins for the React SPA. |
| K3 | Define roles `admin`, `user`, `sample:profile-data`, and `sample:admin-report`; map permissions — `admin`: user/access management; `user`: profile; sample roles: protected sample endpoint access. |
| K4 | Ensure token claims and roles align so NestJS guards enforce RBAC consistently. |

---

## User Management Service (NestJS)

| ID | Task |
|----|------|
| U1 | Implement `POST /v1/users` — create user (Keycloak plus optional `UserProfile` in PostgreSQL per PRD data model). |
| U2 | Implement `GET /v1/users` and `GET /v1/users/:id` — list and detail with RBAC; list includes **`realmRoles`** per user (from Keycloak realm role mappings) for admin visibility. |
| U3 | Implement `PATCH /v1/users/:id` and `DELETE /v1/users/:id` — update and delete with correct permissions. |
| U4 | Implement `POST /v1/users/:id/roles` — synchronize direct managed application realm roles (`admin`, `user`, sample service roles) per PRD so checkbox access can add or remove roles. |
| U5 | Implement `GET /v1/users/me` — protected; accept `Authorization: Bearer <token>`. |
| U6 | Map errors: 401 invalid token, 403 unauthorized, 409 user exists, 503 Keycloak unavailable. |
| U7 | Optional: persist `UserProfile` (`keycloakUserId`, `preferences`, `metadata`) in PostgreSQL. |
| U8 | Implement sample RBAC endpoints: `GET /v1/samples/profile-data` for `sample:profile-data`; `GET /v1/samples/admin-report` for `sample:admin-report`. |
| U9 | Implement access management APIs for admins to list/create managed roles and view protected endpoint-to-role mappings. |

---

## React demo UI

| ID | Task |
|----|------|
| UI1 | Login and session: implement OIDC Authorization Code + PKCE against Keycloak (public client); SPA callback route; logout/end-session; attach `Authorization: Bearer` to User Management requests; prefer in-memory access token handling for the demo. |
| UI2 | Dashboard: market-standard launchpad with assigned protected service cards, empty state when no services are assigned, admin-only summary cards, and admin shortcuts. |
| UI3 | Users (admin): professional admin console with user table (**show realm roles per row**), create user form, update/delete selected user actions, create role form, selected-user access panel, platform role checkbox sync, protected service checkbox sync, and refresh list actions. |
| UI4 | Navbar: Dashboard and Profile for all users; User Management and Insights only for admins; redirect unauthenticated users to login. |
| UI5 | Loading states for API calls; surface API errors via alert or toast; target UI page load under PRD guidance where measurable. |
| UI6 | Profile page: show identity details and platform roles (`user`, `admin`) without exposing raw token claims or service-role noise. |
| UI7 | Admin Insights page: show total users, admin count, service assignments, and user creation failure metrics without exposing raw metrics scrape output. |

---

## Security & resilience

| ID | Task |
|----|------|
| S1 | Implement NestJS role-based guards aligned with Keycloak roles and the permission matrix in the PRD. |
| S2 | Add rate limiting on authentication and user-management endpoints. |
| S3 | Review XSS and token exposure in the UI; keep sensitive debug visibility appropriate for a demo. |

---

## Observability

| ID | Task |
|----|------|
| O1 | Emit metrics: `login_requests_total`, `api_latency`, `user_creation_failures`. |
| O2 | Structured JSON logging and request IDs on the User Management service. |

---

## Testing

| ID | Task |
|----|------|
| T1 | Unit tests for core services (authentication helpers, user creation, guards). |
| T2 | Integration tests against Keycloak (user lifecycle, tokens, roles) using a test realm or containers. |
| T3 | End-to-end tests: login flow and critical UI paths (admin creates user, list updates). |

---

## Deployment & performance

| ID | Task |
|----|------|
| D1 | Package or containerize Keycloak, the User Management service, and React UI; provide Compose or deployment manifests as needed. |
| D2 | Validate PRD KPIs in a dev environment: login success rate, token validation p95, API p95, user creation success. |

---

## Acceptance criteria

| ID | Task |
|----|------|
| AC1 | Users can complete login; protected APIs reject invalid or missing tokens and enforce roles. |
| AC2 | Admin can create users, select a user, assign platform roles and protected service access via checkboxes, and see users in the list **with realm roles shown**. |
| AC3 | Developers have a documented integration path: base URLs, auth flow, and sample RBAC API usage. |

---

## Suggested implementation order

1. F1 → F2 → K1 → K2 → K3 → K4  
2. U1 → U2 → U3 → U4 → U5 → U6 → U7  
3. UI1 → UI2 → UI3 → UI4 → UI5  
4. S1 → S2 → S3  
5. O1 → O2  
6. T1 → T2 → T3  
7. D1 → D2  
8. AC1 → AC2 → AC3  

Phase 2 and 3 items in the PRD (multi-tenant, Azure AD, SAML, advanced admin UI, audit logs, SCIM) are out of scope for this checklist.
