# 🧾 Product Requirements Document (PRD)

## AuthCore – Authentication & User Management Platform (v1)

---

# 1. 🧠 Problem Statement

## Background

Engineering teams repeatedly build authentication and user management systems, leading to:

* inconsistent security practices
* duplicated effort
* slow onboarding for new services

## Problem

There is no centralized, reusable platform that:

* standardizes authentication (OAuth2/OIDC)
* provides user lifecycle management
* integrates easily with microservices and UI apps

## Goal

Build a **plug-and-play Auth + User Management platform** with:

* secure authentication via Keycloak
x* API-driven user management
* demo UI for admin and developers

---

# 2. 🎯 Objectives & Success Metrics

## Objectives

* Enable login via OAuth2/OIDC
* Provide RBAC-based authorization
* Offer user management APIs
* Deliver a working demo UI (React)

## KPIs

| Metric                         | Target  |
| ------------------------------ | ------- |
| Login success rate             | ≥ 99.9% |
| Token validation latency (p95) | < 50ms  |
| API latency (p95)              | < 200ms |
| User creation success rate     | ≥ 99%   |
| UI page load time              | < 2s    |

---

# 3. 👤 Users & Personas

### End User

* logs into system
* accesses protected resources

### Admin User

* creates users
* assigns roles

### Developer

* integrates APIs into services
* uses UI for testing

---

# 4. 🧱 System Architecture

No dedicated Backend-for-Frontend (BFF): the SPA completes OAuth2/OIDC with Keycloak using **Authorization Code + PKCE** (public client); the User Management API validates JWTs from Keycloak’s JWKS. This reduces operational surface and matches common large-scale web patterns (thin client, identity provider, stateless API).

```text
React UI (Demo App)
   │  OAuth2/OIDC (Authorization Code + PKCE)
   ├──────────────────────────► Keycloak (OIDC Provider)
   │                                      ↓
   │                               PostgreSQL (Keycloak DB)
   │
   │  HTTPS + Bearer JWT
   └──────────────────────────► User Management Service (NestJS)
                                       ↓
                                  PostgreSQL (optional app data)
```

---

# 5. 🔐 Functional Requirements

---

## 5.1 Authentication

### Features

* OAuth2 Authorization Code Flow **with PKCE** (browser → Keycloak)
* Login and logout via Keycloak OIDC endpoints (discovery, authorize, token, end-session as applicable)
* JWT access tokens issued by Keycloak; APIs validate signatures and claims via JWKS

### Responsibilities

* **React SPA:** Start login redirect, handle OAuth callback route, store tokens appropriately for a public client (prefer in-memory for access tokens in demos), send `Authorization: Bearer` to backend APIs, trigger logout / session end at Keycloak when the user signs out.
* **User Management Service:** Validate JWTs; no browser OAuth redirect handling required on this service.

### APIs (application)

Authentication redirects and token exchange occur between the **browser and Keycloak** per OIDC; the platform does not expose separate `/auth/login` or `/auth/callback` routes on NestJS for v1.

---

## 5.2 Authorization

### Model: RBAC

#### Roles

* admin
* user
* sample:profile-data
* sample:admin-report

#### Permissions Mapping

| Role                | Permissions                                      |
| ------------------- | ------------------------------------------------ |
| admin               | create_user, delete_user, manage_user_access     |
| user                | view_profile                                     |
| sample:profile-data | call `/v1/samples/profile-data`                  |
| sample:admin-report | call `/v1/samples/admin-report`                  |

Admins can assign application access from the Users page by selecting a user and checking platform roles or protected service access. Checking or unchecking `admin`, `user`, `sample:profile-data`, or `sample:admin-report` updates the user's direct Keycloak realm role mappings for those managed application roles.

---

## 5.3 User Management APIs

```http
POST   /v1/users
GET    /v1/users
GET    /v1/users/:id
PATCH  /v1/users/:id
DELETE /v1/users/:id
POST   /v1/users/:id/roles
GET    /v1/access/roles
POST   /v1/access/roles
GET    /v1/access/protected-endpoints
```

* **`GET /v1/users`** returns each user’s Keycloak fields plus a **`realmRoles`** string array (direct realm role mappings), sorted with managed application roles first, so the admin UI can show who holds which roles.
* **`POST /v1/users/:id/roles`** accepts `{ "roles": ["admin", "user", "sample:profile-data", "sample:admin-report"] }` and synchronizes the direct managed application realm roles for that user. Passing an empty array removes managed application roles while leaving unrelated Keycloak roles untouched.
* **`GET /v1/access/roles`** returns managed platform, service, and custom application roles for the admin UI.
* **`POST /v1/access/roles`** creates a safe managed realm role using an `app:` or `sample:` prefix.
* **`GET /v1/access/protected-endpoints`** returns configured endpoint-to-required-role mappings so admins can grant the right service access.

---

## 5.4 Protected API

```http
GET /v1/users/me
Authorization: Bearer <token>
```

### Sample RBAC Endpoints

```http
GET /v1/samples/profile-data
Authorization: Bearer <token>
Required role: sample:profile-data

GET /v1/samples/admin-report
Authorization: Bearer <token>
Required role: sample:admin-report
```

These endpoints exist for developers and admins to verify role-based access from the React demo UI.

---

# 6. 🔄 User Journeys

## 6.1 Login Flow

1. User opens UI
2. Clicks "Login"
3. Redirect to Keycloak
4. User authenticates
5. Redirect back to UI
6. Token issued
7. Access granted

---

## 6.2 Admin Flow

1. Admin logs in
2. Navigates to Users page
3. Creates new user
4. Selects a user from the directory
5. Assigns platform roles and protected service access by checking the desired access cards, which calls `POST /v1/users/:id/roles`
6. User appears in the directory **with realm roles visible** (managed application roles plus any directly mapped Keycloak realm roles returned by the API)
7. Admin or developer validates access from the Protected Samples page by calling sample RBAC endpoints

---

# 7. 🎨 UI Requirements (React Demo App)

## 7.1 Pages

### Login Page

* Button: “Login with Keycloak”
* Initiates OIDC Authorization Code flow with PKCE (redirect to Keycloak; callback handled by the SPA route)

---

### Dashboard Page

* Acts as a workspace launchpad
* Shows assigned protected services as cards; services do not appear unless access is granted
* Shows admin-only user, admin, and service-assignment summary cards
* Provides admin shortcuts to User Management and Insights

---

### Profile Page

* Displays profile information: email, username, subject
* Shows platform access only (`user`, `admin`) without exposing service roles or raw token claims

---

### Users Page (Admin)

#### Components

* User list table (**directory columns:** ID, email, full name, service access count, **realm roles** — chips/badges per role so admins can see assignments at a glance)
* Create user form
* Selected-user profile update form
* Selected-user access panel with platform role checkboxes (`user`, `admin`) and protected service checkboxes (`sample:profile-data`, `sample:admin-report`)
* Create role form for managed `app:` / `sample:` realm roles

#### Form Fields

* Email
* Password
* First Name
* Last Name

#### Actions

* Create user
* Update selected user
* Delete selected user
* Select user
* Check/uncheck platform role and protected service access
* Create managed role
* Refresh list

---

### Protected Services Experience

#### Components

* Service cards shown on the Dashboard only for protected endpoints the current token can access
* Empty state when no protected services are assigned
* Call button per sample endpoint
* Success/error response display

#### Actions

* Call assigned profile-data sample endpoint
* Call assigned admin-report sample endpoint

---

### Insights Page (Admin)

#### Components

* Total users, admins, service assignments, and user creation failure metrics

#### Actions

* View operational and access-management signals

---

## 7.2 Navigation

```text
Navbar:
- Dashboard
- Profile
- User Management (admin only)
- Insights (admin only)
```

---

## 7.3 UI Behavior

* Unauthorized access → redirect to login
* Users only see menus and service cards they are authorized to access
* API errors → show alert/toast
* Loading states for API calls

---

# 8. 🔐 Security & Threat Model

## Threats

* Token theft (XSS)
* Replay attacks
* Unauthorized API access

## Mitigations

* JWT validation via JWKS
* Short-lived tokens
* Prefer minimal token exposure in the browser (in-memory access token; avoid long-lived tokens in `localStorage` where feasible)
* Role-based guards
* Rate limiting

---

# 9. 🗄 Data Model

## Keycloak (Identity)

* id
* email
* roles

Keycloak stores realm, client, user, credential, role, and session metadata in a dedicated PostgreSQL database for local development and deployment parity. The local compose stack creates the `keycloak` database and `keycloak` schema before Keycloak runs its own migrations.

## App DB (optional)

```json
UserProfile:
{
  "keycloakUserId": "uuid",
  "preferences": {},
  "metadata": {}
}
```

---

# 10. 🔌 API Contracts

## Create User

### Request

```json
{
  "email": "user@example.com",
  "password": "string",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Response

```json
{
  "status": "created"
}
```

---

# 11. ⚠️ Error Handling

| Scenario             | Code |
| -------------------- | ---- |
| Invalid token        | 401  |
| Unauthorized         | 403  |
| User exists          | 409  |
| Keycloak unavailable | 503  |

---

# 12. 📊 Observability

## Metrics

* login_requests_total
* api_latency
* user_creation_failures

## Logging

* structured logs (JSON)
* request IDs

---

# 13. 🚀 Scalability

## Assumptions

* 10K users
* 100 RPS

## Strategy

* stateless User Management API
* horizontal scaling
* Keycloak clustering (future)

---

# 14. 🧪 Testing Strategy

* Unit tests (services)
* Integration tests (Keycloak API)
* E2E tests (login + UI flow)

---

# 15. 📦 Deployment

## Components

* Keycloak (Docker)
* User Management Service (NestJS)
* React UI

## Environments

* local
* dev
* prod

---

# 16. ⚖️ Trade-offs

### Decision: Use Keycloak

**Pros**

* built-in OAuth2/OIDC
* enterprise features

**Cons**

* operational overhead
* external dependency

### Decision: No separate BFF

**Rationale**

* PKCE allows a public SPA to complete OIDC with Keycloak without a server-side OAuth callback handler.
* One fewer service to deploy, monitor, and secure; User Management stays the single backend for `/v1/*`.
* A BFF can be added later if product requirements need HTTP-only cookie sessions or UI-specific API aggregation.

---

# 17. 🔮 Future Roadmap

## Phase 2

* Multi-tenant (realm per tenant)
* Azure AD integration
* SAML support

## Phase 3

* Admin UI (advanced)
* Audit logs
* SCIM provisioning

---

# 18. ✅ Success Criteria

* Users can log in successfully
* Protected APIs enforce auth
* Admin UI manages users
* System meets performance targets

---
