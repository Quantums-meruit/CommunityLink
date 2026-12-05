# CommunityLink
## Final Project Documentation — As-Built System

**Document type:** System overview, software design description, implementation record and handover guide  
**Document version:** 1.0  
**Prepared:** 5 December 2026  
**Repository:** https://github.com/Quantums-meruit/CommunityLink  
**Documentation baseline:** `recovery/communitylink-quality-fixes`  
**Status:** Implementation documentation for the reviewed recovery branch; production verification is still outstanding.

---

## Document purpose and status

This document describes the CommunityLink application as it is represented in the current repository implementation. It is an **as-built document**, prepared after implementation and recovery work. It is not a restatement of the original proposal and it does not imply that every feature originally proposed has been delivered.

The earlier project proposal and technical planning documents describe the intended product and possible future scope. This document records the current software structure, implemented modules, API, data model, security approach, local setup, deployment configuration, automated checks and known limitations.

### Evidence and status language

The following terms are used throughout:

- **Implemented in source:** the feature or configuration is present in the reviewed repository branch.
- **Automated check passed:** a relevant automated test or build completed successfully in GitHub Actions.
- **Requires live verification:** the feature depends on deployed services, real credentials, a running database or browser behavior that has not been verified in this documentation pass.
- **Not implemented in current scope:** the feature was part of the broader proposal or an idea, but is not represented as a complete current application module.

The recovery work is held on `recovery/communitylink-quality-fixes` and in draft pull request #34. The `main` branch and production services were not changed by that pull request at the time this document was prepared.

---

# 1. Executive Summary

CommunityLink is a full-stack web application for discovering and participating in communities. It provides user accounts and profiles, community creation and membership, community posts and comments, post likes, events and registrations, business listings, opportunities and applications, notifications, reporting and administrator tools.

The application is implemented as a React frontend and a Node.js/Express REST API backed by MongoDB through Mongoose. Authentication uses signed JSON Web Tokens stored in HTTP-only cookies. The frontend and backend are designed to be deployed separately, with Vercel for the client, Render for the API and MongoDB Atlas for persistent data. Cloudinary is an optional external service for profile image uploads.

The current implementation is a community platform with several connected resource modules. It should not be described as a complete collaboration suite: skills directories, structured help requests, project workspaces/task boards and direct messaging are not present as complete modules in the current route and page structure.

## 1.1 Current implementation snapshot

| Area | Current implementation |
|---|---|
| Frontend | React 19, Vite, React Router 7, Axios |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose 8 |
| Authentication | bcryptjs password hashing; JWT in HTTP-only cookie |
| Authorization | Global administrator role plus community membership roles |
| Core community features | Communities, membership, feed posts, comments, likes |
| Other platform modules | Events, registrations, businesses, opportunities, applications |
| Platform services | Notifications, reports, admin dashboard and moderation routes |
| Image hosting | Optional Cloudinary profile-image upload |
| Frontend hosting target | Vercel |
| Backend hosting target | Render |
| Database hosting target | MongoDB Atlas |
| Automated checks | Node test runner backend suite and Vite production build through GitHub Actions |

---

# 2. Product Overview

## 2.1 Problem addressed

CommunityLink provides a shared online space where people can find communities, participate in discussions, discover events and opportunities, and share local business information. It aims to make community participation more organized than relying only on disconnected social feeds or informal messaging groups.

## 2.2 Current product objectives

The implemented product is intended to let a member:

1. Register and sign in securely.
2. Maintain a basic profile.
3. Discover public communities and view community details.
4. Create a community or join an existing community.
5. Participate in a community feed when membership permissions allow it.
6. Publish posts, comment on posts, and like or unlike posts.
7. Discover events and register for them.
8. Browse and submit business listings, subject to review.
9. Discover opportunities and submit applications.
10. Receive and manage in-app notifications.
11. Submit reports about content or platform resources.

Administrators can manage platform users, review business listings and reports, and change content status through protected administration routes.

## 2.3 Intended users

- **Visitors:** browse publicly visible content and discover communities, events, businesses and opportunities.
- **Registered members:** manage profiles, join communities, interact with posts, register for events and apply for opportunities.
- **Community owners:** manage communities and their membership.
- **Community moderators:** perform permitted community moderation and member-management actions.
- **Platform administrators:** perform platform-wide user, content, business and report management.

## 2.4 Product boundary

The original proposal included a wider vision involving skills exchange, help requests, collaborative projects/tasks and direct communication. Those ideas remain useful product direction, but they must not be presented as completed features in the current implementation. See Section 15 for the scope and known limitations.

---

# 3. System Architecture

## 3.1 High-level architecture

```mermaid
flowchart LR
    U[Member / Visitor] --> FE[React + Vite Frontend]
    FE -->|HTTPS JSON requests + cookie| API[Express REST API]
    API --> AUTH[Authentication and Authorization]
    API --> DB[(MongoDB Atlas / MongoDB)]
    API --> CL[Cloudinary - optional profile images]
    CI[GitHub Actions] -->|npm ci, tests, build| REPO[GitHub Repository]
    REPO --> FE
    REPO --> API
    FE --> V[Vercel]
    API --> R[Render]
    V -->|API requests| R
    R --> DB
```

The browser loads the React application from Vercel. The React application uses a shared Axios client to call the Express API. The API validates the request, checks authentication and permissions where required, reads or writes MongoDB documents through Mongoose, and returns JSON responses. Profile image uploads may be sent to Cloudinary when its credentials are configured.

## 3.2 Repository structure

The repository uses the existing `client/` and `server/` directory names. These correspond to the frontend and backend names used in the earlier planning documents.

```text
CommunityLink/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── forms/
│   │   │   └── layout/
│   │   ├── context/
│   │   ├── pages/
│   │   │   ├── Admin/
│   │   │   ├── Auth/
│   │   │   ├── Businesses/
│   │   │   ├── Dashboard/
│   │   │   ├── Events/
│   │   │   ├── Home/
│   │   │   └── Profile/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── server/
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── 13-deployment-guide.md
│   ├── 14-api-reference.md
│   └── 15-as-built-project-documentation.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── package.json
├── package-lock.json
├── render.yaml
├── README.md
└── AUDIT-AND-TEST-REPORT.md
```

The API route definitions are currently consolidated in `server/src/routes/index.js`. Models, middleware and configuration are separated into their own files. This is the actual structure and should not be confused with the more extensively modular controller/service layout suggested in the earlier blueprint.

## 3.3 Frontend architecture

The frontend is a React single-page application built with Vite.

- `main.jsx` and the application root initialize the client application.
- `AuthContext` provides shared user/session state.
- `AppRoutes.jsx` defines the page routes and lazy-loads page modules.
- `ProtectedRoute` requires an authenticated user.
- `AdminRoute` restricts administrator pages to users whose global role is `admin`.
- `MainLayout` provides the application shell, navigation, account links and sign-out behavior.
- `ResourceList` and `ResourceForm` provide reusable list and create-form patterns for several resource types.
- `services/api.js` configures the shared Axios client and common API error handling.

The application uses lazy loading with React Suspense for page-level loading states.

### Current frontend routes

| Route | Page / purpose | Access |
|---|---|---|
| `/` | Home | Public |
| `/login` | Sign in | Public |
| `/register` | Register | Public |
| `/communities` | Browse communities | Public |
| `/communities/:id` | Community detail and feed | Public/optional session |
| `/communities/create` | Create a community | Authenticated |
| `/events` | Browse events | Public |
| `/events/:id` | Event details | Public |
| `/events/create` | Create an event | Authenticated |
| `/businesses` | Browse business listings | Public |
| `/businesses/:id` | Business details | Public |
| `/businesses/create` | Submit a business listing | Authenticated |
| `/opportunities` | Browse opportunities | Public |
| `/opportunities/:id` | Opportunity details | Public |
| `/opportunities/create` | Publish an opportunity | Authenticated |
| `/dashboard` | Member dashboard | Authenticated |
| `/profile` | Member profile | Authenticated |
| `/applications` | Current user's applications | Authenticated |
| `/notifications` | Current user's notifications | Authenticated |
| `/admin` | Administration dashboard | Platform admin |
| `/admin/businesses` | Business review | Platform admin |
| `*` | Not-found page | Public |

A protected route is a frontend navigation control. The backend still performs the authoritative authorization checks for protected data and write operations.

## 3.4 Backend architecture

The backend is an Express application.

- `server/src/server.js` validates required environment settings, connects to MongoDB, starts the HTTP server and handles process shutdown signals.
- `server/src/app.js` configures Express middleware, health/readiness endpoints, API route mounting and error handling.
- `server/src/config/db.js` manages the MongoDB connection and exposes database readiness state.
- `server/src/config/cors.js` configures credentialed CORS from the configured frontend origin allowlist.
- `server/src/middleware/authMiddleware.js` implements required and optional authentication.
- `server/src/middleware/roleMiddleware.js` provides the platform administrator guard.
- `server/src/middleware/csrfMiddleware.js` checks request origins for state-changing requests.
- `server/src/routes/index.js` defines the current REST API and resource-level permission logic.
- `server/src/models/` defines Mongoose schemas and relationships.
- `server/src/utils/` contains token and profile-update helpers.

As of this documentation baseline, route handlers are grouped in one central router rather than split into separate feature controllers and services. A future refactor should preserve route behavior and team integration contracts.

---

# 4. Technology Stack and Dependencies

| Layer | Technology | Purpose |
|---|---|---|
| Frontend language | JavaScript / ES modules | Application logic |
| UI | React 19 | Component-based interface |
| Build/dev server | Vite 6 | Development and production builds |
| Routing | React Router 7 | Client-side navigation |
| HTTP client | Axios | API requests with cookie credentials |
| Backend runtime | Node.js | Server runtime |
| API framework | Express 4 | REST API and middleware |
| ODM | Mongoose 8 | MongoDB schemas and queries |
| Database | MongoDB | Persistent application data |
| Password security | bcryptjs | Password hashing and verification |
| Session token | jsonwebtoken | JWT signing and verification |
| Cookies | cookie-parser | Read HTTP-only session cookies |
| Security headers | Helmet | HTTP security headers |
| Rate limiting | express-rate-limit | Limit repeated authentication and report requests |
| File upload | Multer | Receive profile image uploads |
| Image hosting | Cloudinary SDK | External image storage (optional) |
| Hosting | Vercel, Render | Frontend and API hosting |
| CI | GitHub Actions | Automated tests and production build |

The root `package.json` defines npm workspaces for `client` and `server`. The root `package-lock.json` is the shared lockfile and should be used for reproducible installation.

---

# 5. Functional Modules

## 5.1 Authentication and accounts

Implemented capabilities:

- User registration with name, email and password.
- Email normalization and basic validation.
- Password hashing with bcryptjs before persistence.
- Login with password verification.
- Logout by clearing the session cookie.
- Session restoration through `GET /auth/me`.
- Protected profile and account routes.
- Inactive-account rejection during authentication.

Passwords are excluded from ordinary user queries and are not returned in authentication response objects.

## 5.2 Member profiles

A member can retrieve and update their own profile. The profile model includes name, email, password hash, avatar URL, bio, location, global role and active status. Profile image upload is provided through a multipart endpoint and requires Cloudinary to be configured.

## 5.3 Communities and membership

Members can browse communities, create communities, view community details, join or request membership, leave communities and view member lists subject to visibility and permission rules.

Community membership is represented separately from the community document. A membership record associates a user with a community and stores a community-specific role and membership status.

Community roles are:
- `owner`
- `moderator`
- `member`

Membership statuses are:
- `pending`
- `active`
- `rejected`
- `banned`

Community visibility is either `public` or `private`. The backend enforces visibility and membership rules; frontend controls alone do not grant access.

## 5.4 Community feed, posts, comments and likes

The community feed supports:
- Publishing text posts in a community.
- Retrieving a paginated feed.
- Viewing post author information and timestamps.
- Editing or removing posts subject to ownership/moderation permissions.
- Adding, editing and removing comments subject to permissions.
- Liking and unliking posts.
- Reporting posts.

A post stores its community, author, content, optional image URL, visibility, likes and moderation status. Likes are stored as references to user records. The API uses MongoDB's `$addToSet` for likes and `$pull` for unlikes, preventing duplicate references from repeated like requests.

### Feed performance improvement

The feed endpoint retrieves the comments for the current page of posts in one batched database query. This avoids the previous pattern of issuing a separate comments request for every post. The Comment schema includes an index supporting post/status/creation-time retrieval.

When a comment is created, the API returns the populated author. The frontend can append that comment to the visible list without refetching the full comment list.

## 5.5 Events and registrations

Members can browse events, view event details, create events in communities, register and cancel registrations. Event data includes its community, creator, title, description, venue, start and end dates, capacity, registered count and status.

An event's end time must be later than its start time. Registrations are stored as separate records associating an event and a user. A unique compound index prevents duplicate event/user registration records.

## 5.6 Business listings

Authenticated users can submit business listings. A business record includes name, description, category, location, contact email, phone, website, optional image, creator and review status.

Business review statuses are:
- `pending`
- `approved`
- `rejected`
- `suspended`

Platform administrators can review business submissions and change their status. The public listing experience should be understood in conjunction with the API's status filtering.

## 5.7 Opportunities and applications

Members can browse opportunities, view opportunity details, publish opportunities and submit applications. Opportunity records include title, description, category, organization, optional community, creator, deadline, application instructions and publication status.

Application statuses are:
- `submitted`
- `reviewing`
- `accepted`
- `rejected`
- `withdrawn`

A unique compound index on opportunity and applicant prevents a user from creating duplicate application records for the same opportunity.

## 5.8 Notifications

The application includes in-app notification records. A notification stores its recipient, type, message, optional resource type and ID, and read/unread state. Authenticated members can list notifications and mark one or all notifications as read.

Notifications are database-backed application records; this implementation does not imply real-time push delivery or a WebSocket service.

## 5.9 Reporting and moderation

Members can submit reports concerning supported resource types, including users, posts, comments, businesses and opportunities. Reports include a reporter, target type and ID, reason, optional details, status and review information.

Administrators can view and process reports and update content moderation status. Authentication, rate limiting and administrator checks are applied to relevant routes.

## 5.10 Administration

The current administrator API provides:
- Dashboard statistics.
- User listing and account status management.
- Business listing review.
- Report listing and review.
- Content status moderation.

The frontend exposes administrator dashboard and business-review routes. Platform administration is controlled by the user's `globalRole`, which is separate from a user's role inside an individual community.

---

# 6. Data Model and Relationships

MongoDB stores the application data as collections managed through Mongoose models.

## 6.1 Collections

| Model / collection | Purpose | Main relationships |
|---|---|---|
| User | Accounts and profiles | Referenced by memberships, posts, comments, events, businesses, applications, reports and notifications |
| Community | Community information and visibility | Owned by a user; referenced by memberships, posts and events |
| Membership | User membership and community role | References User and Community |
| Post | Community feed posts and likes | References Community and User; contains User references in likes |
| Comment | Replies to posts | References Post and User |
| Event | Community events | References Community and creator User |
| EventRegistration | Event attendance/registration | References Event and User |
| Business | Business listings and review state | References creator User |
| Opportunity | Opportunity listings | References creator User and optionally Community |
| Application | Applications to opportunities | References Opportunity and applicant User |
| Report | User-submitted moderation reports | References reporter User and polymorphic target ID/type |
| Notification | In-app messages and read state | References recipient User and optional resource |

## 6.2 Main relationship diagram

```mermaid
erDiagram
    USER ||--o{ MEMBERSHIP : joins
    COMMUNITY ||--o{ MEMBERSHIP : has
    USER ||--o{ COMMUNITY : owns
    COMMUNITY ||--o{ POST : contains
    USER ||--o{ POST : authors
    POST ||--o{ COMMENT : receives
    USER ||--o{ COMMENT : writes
    POST }o--o{ USER : likes
    COMMUNITY ||--o{ EVENT : hosts
    USER ||--o{ EVENT : creates
    EVENT ||--o{ EVENT_REGISTRATION : has
    USER ||--o{ EVENT_REGISTRATION : registers
    USER ||--o{ BUSINESS : submits
    USER ||--o{ OPPORTUNITY : creates
    OPPORTUNITY ||--o{ APPLICATION : receives
    USER ||--o{ APPLICATION : submits
    USER ||--o{ REPORT : submits
    USER ||--o{ NOTIFICATION : receives
```

## 6.3 Important indexes and uniqueness rules

- User email is unique.
- Community slug is unique.
- Membership has a unique compound index on user and community.
- EventRegistration has a unique compound index on event and user.
- Application has a unique compound index on opportunity and applicant.
- Post has an index supporting community/status/creation-time feed queries.
- Comment has an index supporting post/status/creation-time feed comment queries.

These constraints help prevent duplicate membership, registration and application records and improve common feed queries.

---

# 7. API Design and Endpoint Reference

## 7.1 Base paths

Local API base:

`http://localhost:5000/api/v1`

Production API base:

`https://<render-service-host>/api/v1`

The server also mounts the route tree under `/api` for compatibility. The health endpoints are separate from the versioned router.

## 7.2 Health and readiness

| Method | Path | Meaning |
|---|---|---|
| GET | `/api/health` | Process liveness; confirms the HTTP API is responding |
| GET | `/api/ready` | Database readiness; returns success only when Mongoose reports a connected database |

A successful health response does not, by itself, prove that MongoDB is connected. Use readiness when checking database availability.

## 7.3 Response conventions

Successful responses use:

```json
{
  "success": true,
  "data": {}
}
```

Expected errors use:

```json
{
  "success": false,
  "message": "A human-readable explanation."
}
```

Paginated list responses contain `data.items` and `data.pagination`. The shared pagination helper defaults to page 1 and 10 records and clamps the page size to a maximum of 50.

## 7.4 Authentication and profile endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/logout` | Public |
| GET | `/auth/me` | Optional authentication |
| GET | `/users/me` | Authenticated |
| PATCH | `/users/me` | Authenticated |
| POST | `/users/me/avatar` | Authenticated; multipart image field `avatar` |

## 7.5 Community and membership endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/communities` | Public/optional authentication |
| POST | `/communities` | Authenticated |
| GET | `/communities/:id` | Public/optional authentication |
| PATCH | `/communities/:id` | Owner/platform admin |
| DELETE | `/communities/:id` | Owner/platform admin; archives the community |
| POST | `/communities/:id/join` | Authenticated |
| POST | `/communities/:id/leave` | Authenticated active member |
| GET | `/communities/:id/members` | Subject to membership/manager permissions |
| PATCH | `/communities/:id/members/:userId` | Community manager/platform admin |

## 7.6 Posts, comments, likes and reports

| Method | Endpoint | Access |
|---|---|---|
| GET | `/communities/:id/posts` | Public/optional authentication, subject to community visibility |
| POST | `/communities/:id/posts` | Active community member/platform admin |
| GET | `/posts/:id` | Public/optional authentication, subject to visibility |
| PATCH | `/posts/:id` | Author/community manager/platform admin |
| DELETE | `/posts/:id` | Author/community manager/platform admin |
| GET | `/posts/:id/comments` | Public/optional authentication, subject to visibility |
| POST | `/posts/:id/comments` | Authenticated; community access rules apply |
| PATCH | `/comments/:id` | Author/community manager/platform admin |
| DELETE | `/comments/:id` | Author/community manager/platform admin |
| POST | `/posts/:id/like` | Authenticated; community access rules apply |
| DELETE | `/posts/:id/like` | Authenticated; community access rules apply |
| POST | `/posts/:id/reports` | Authenticated; report rate limit applies |
| POST | `/comments/:id/reports` | Authenticated; report rate limit applies |

## 7.7 Events and registrations

| Method | Endpoint | Access |
|---|---|---|
| GET | `/events` | Public/optional authentication |
| GET | `/communities/:id/events` | Subject to community visibility |
| POST | `/communities/:id/events` | Authenticated community manager/authorized member |
| GET | `/events/:id` | Public/optional authentication |
| PATCH | `/events/:id` | Event/community manager/platform admin |
| DELETE | `/events/:id` | Event/community manager/platform admin |
| POST | `/events/:id/register` | Authenticated |
| DELETE | `/events/:id/register` | Authenticated registrant |
| GET | `/events/:id/registrations` | Authorized event/community manager |

## 7.8 Business endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/businesses` | Public |
| POST | `/businesses` | Authenticated |
| GET | `/businesses/:id` | Public, subject to listing status |
| PATCH | `/businesses/:id` | Listing owner/platform admin |
| DELETE | `/businesses/:id` | Listing owner/platform admin |
| PATCH | `/businesses/:id/status` | Platform admin |

## 7.9 Opportunities and applications

| Method | Endpoint | Access |
|---|---|---|
| GET | `/opportunities` | Public |
| POST | `/opportunities` | Authenticated |
| GET | `/opportunities/:id` | Public |
| PATCH | `/opportunities/:id` | Creator/platform admin |
| DELETE | `/opportunities/:id` | Creator/platform admin |
| POST | `/opportunities/:id/applications` | Authenticated |
| GET | `/applications/me` | Authenticated applicant |
| GET | `/opportunities/:id/applications` | Opportunity owner/platform admin |
| PATCH | `/applications/:id/status` | Opportunity owner/platform admin |

## 7.10 Notifications and administration

| Method | Endpoint | Access |
|---|---|---|
| GET | `/notifications` | Authenticated recipient |
| PATCH | `/notifications/:id/read` | Authenticated recipient |
| PATCH | `/notifications/read-all` | Authenticated recipient |
| GET | `/admin/dashboard` | Platform admin |
| GET | `/admin/businesses` | Platform admin |
| GET | `/admin/users` | Platform admin |
| PATCH | `/admin/users/:id/status` | Platform admin |
| GET | `/admin/reports` | Platform admin |
| PATCH | `/admin/reports/:id` | Platform admin |
| PATCH | `/admin/content/:type/:id/status` | Platform admin |

For exact request payload validation and response examples, the route implementation in `server/src/routes/index.js` remains the authoritative contract. The companion API reference is `docs/14-api-reference.md`.

---

# 8. Authentication, Authorization and Security

## 8.1 Authentication flow

1. A visitor submits registration or login details from the React interface.
2. The API validates the request.
3. During registration, the password is hashed with bcryptjs before the user record is created.
4. During login, the submitted password is compared with the stored hash.
5. The API signs a JWT and sets it in an HTTP-only cookie.
6. The browser sends that cookie with subsequent credentialed Axios requests.
7. The API verifies the JWT and loads the current active user for protected requests.
8. Logout clears the cookie and the frontend clears its shared user state.

The frontend does not need to read the token. The cookie is marked HTTP-only and, in production, Secure.

## 8.2 Authorization model

CommunityLink distinguishes two role levels.

**Global role**
- `user`
- `admin`

**Community membership role**
- `owner`
- `moderator`
- `member`

A platform administrator can perform platform-level administration. A community owner or moderator has management rights within the relevant community according to the route's permission checks. Being a community moderator does not automatically make a user a platform administrator.

## 8.3 Security controls present in source

- Password hashing with bcryptjs.
- HTTP-only session cookie.
- JWT verification and active-account checks.
- Server-side authentication and resource-level authorization.
- Helmet security headers.
- Credentialed CORS with configured origin allowlist.
- State-changing request origin validation.
- Rate limiting on authentication and report endpoints.
- JSON request size limit.
- Basic input validation and Mongoose schema validation.
- No database or JWT secrets should be exposed through frontend `VITE_*` variables.

## 8.4 CORS and cookie requirements

The frontend and API are hosted on separate origins in the intended production arrangement. The following settings must match:

- Render `CLIENT_URL`: exact Vercel origin, including `https://` and hostname, with no path.
- Render `COOKIE_SAME_SITE=none`: required for cross-site cookie use between the hosted frontend and API.
- Production cookie: Secure and HTTP-only.
- CORS: credentials enabled and allowed origin set to the exact frontend origin.
- State-changing request origin middleware: uses the same `CLIENT_URL` allowlist.
- Frontend `VITE_API_URL`: Render API origin ending in `/api/v1`.

A successful build does not prove that browser cookies or CORS work on the live domains. Those must be checked in browser developer tools after deployment.

---

# 9. Environment Configuration

## 9.1 Backend environment

Create `server/.env` from `server/.env.example`.

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No; Render supplies it | HTTP server port; local default is 5000 |
| `NODE_ENV` | Yes in production | Runtime environment |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Private signing secret, at least 32 characters |
| `JWT_EXPIRES_IN` | Optional | JWT expiry configuration |
| `CLIENT_URL` | Yes in production | Exact allowed frontend origin(s), comma-separated if needed |
| `COOKIE_NAME` | Optional | Session cookie name; default `communitylink_token` |
| `COOKIE_SAME_SITE` | Recommended in production | Set to `none` for cross-site hosted frontend/API |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary account name |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |

The server also accepts `MONGO_URI` as a legacy alternative to `MONGODB_URI`.

## 9.2 Frontend environment

Create `client/.env` from `client/.env.example`.

| Variable | Local value | Production value |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Render API origin ending in `/api/v1` |

Never place MongoDB credentials, JWT signing secrets or Cloudinary API secrets in frontend environment variables. All variables prefixed with `VITE_` are exposed to the browser bundle.

## 9.3 Secret handling

- Keep real `.env` files out of Git.
- Use Render's environment-variable dashboard for production backend secrets.
- Use Vercel environment settings only for public frontend configuration.
- Use a unique, randomly generated JWT secret in production.
- Use a MongoDB database user with only the privileges the application requires.
- Do not paste database credentials or production secrets into source code, documentation or public issue reports.

---

# 10. Local Installation and Execution

## 10.1 Prerequisites

- Node.js 20 LTS or newer.
- npm 10 or newer.
- MongoDB Atlas or a local MongoDB service.
- Git.

## 10.2 Setup

From the repository root:

```bash
git clone https://github.com/Quantums-meruit/CommunityLink.git
cd CommunityLink
npm ci
```

Create local environment files:

- Copy `server/.env.example` to `server/.env`.
- Copy `client/.env.example` to `client/.env`.

Set a working MongoDB URI and a private JWT secret in `server/.env`. Keep the local frontend origin as `http://localhost:5173`.

## 10.3 Start the application

Open two terminals from the repository root.

Terminal 1 — backend:

```bash
npm run dev:server
```

Terminal 2 — frontend:

```bash
npm run dev:client
```

Open the frontend at:

`http://localhost:5173`

API health check:

`http://localhost:5000/api/health`

API readiness check:

`http://localhost:5000/api/ready`

## 10.4 Root commands

| Command | Purpose |
|---|---|
| `npm ci` | Install dependencies from the root lockfile |
| `npm run dev:client` | Start the Vite development server |
| `npm run dev:server` | Start the Express server with nodemon |
| `npm run build` | Build the frontend for production |
| `npm test` | Run the backend Node test suite |
| `npm start` | Start the backend in production mode |

---

# 11. Administrator Setup

A normal registration creates a user with global role `user`. The application does not make the first registered user an administrator automatically.

To promote an existing account:

1. Register the intended administrator account through the application.
2. Ensure the backend environment points to the correct MongoDB database.
3. From the `server/` directory, run:

```bash
npm run promote-admin -- admin@example.com
```

Replace the email with the exact registered account email. The script finds that account and updates its `globalRole` to `admin`. It does not create an account if the email does not exist.

After promotion, sign out and sign back in if the current browser session does not reflect the updated role.

Administrator access is sensitive. Promote only trusted accounts and do not expose the database connection string used by the script.

---

# 12. Deployment Architecture and Procedure

## 12.1 Hosting responsibilities

| Service | Hosts | Required configuration |
|---|---|---|
| Vercel | React frontend | Root directory `client`, build output `dist`, `VITE_API_URL` |
| Render | Express API | Repository root, npm workspace install, start command, secrets, health path |
| MongoDB Atlas | Application database | Database user, network access, connection string |
| Cloudinary | Optional profile image storage | Cloud name, API key and API secret |

## 12.2 Render backend

The root `render.yaml` configures a Node web service with:

- Root directory: repository root.
- Build command: `npm ci`.
- Start command: `npm start`.
- Health check path: `/api/health`.

Set the required environment variables in Render:

- `NODE_ENV=production`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `COOKIE_SAME_SITE=none`

Set Cloudinary variables only if image upload is required.

## 12.3 Vercel frontend

- Import the GitHub repository.
- Set Root Directory to `client`.
- Use Vite as the framework.
- Build command: `npm run build`.
- Output directory: `dist`.
- Set `VITE_API_URL` to the Render API origin ending in `/api/v1`.
- Redeploy after environment-variable changes.

The `client/vercel.json` rewrite supports client-side routes by sending application paths to the frontend entry point.

## 12.4 MongoDB Atlas

1. Create a database user with a strong password.
2. Configure Atlas network access to permit the Render service to connect.
3. Copy the application connection string.
4. Replace the username/password placeholders and URL-encode special characters in credentials.
5. Store the completed URI only in Render's `MONGODB_URI` environment setting.

Avoid broad network access rules when a narrower Render outbound IP configuration is available.

## 12.5 Deployment verification

After deployment:

1. Open the Render `/api/health` endpoint and confirm a successful response.
2. Open `/api/ready` and confirm the database reports ready.
3. Load the Vercel frontend and refresh a nested route.
4. Register a test account and verify the browser receives the session cookie.
5. Sign out and sign in again.
6. Join a public community and confirm membership status.
7. Publish a post, add a comment, like it and unlike it.
8. Verify those actions persist after reloading the page.
9. Test event registration and opportunity application.
10. Test administrator-only routes using a properly promoted test administrator.
11. Inspect browser network requests for CORS failures, 401/403/404/500 responses and cookie behavior.
12. Review Render logs and MongoDB Atlas connectivity.

**Deployment status note:** this document records the deployment configuration in the repository. It does not claim that the current production deployment has passed these live checks. The recovery pull request has not itself changed the production services.

---

# 13. Testing and Quality Assurance

## 13.1 Automated checks

The repository's GitHub Actions workflow is defined in `.github/workflows/ci.yml`. It runs:

1. Checkout source.
2. Set up Node.js 20.
3. Install locked workspace dependencies using `npm ci`.
4. Run backend tests using `npm test`.
5. Build the frontend using `npm run build`.

The workflow completed successfully for the application changes in the recovery branch. The later documentation-only changes were also checked through the pull request workflow. This is evidence of automated tests and a successful frontend build, not a complete end-to-end production certification.

## 13.2 Added recovery tests

The recovery branch includes tests for:

- Like endpoint: confirms the authenticated user ID is added through MongoDB's `$addToSet`, and the response includes the liked state and count.
- Unlike endpoint: confirms the authenticated user ID is removed through MongoDB's `$pull`, and the response includes the updated state and count.
- Community feed: confirms the comments for the current post page are fetched in one batched query and included in the feed response.

## 13.3 Recommended manual regression matrix

| Test | Expected result | Evidence still required |
|---|---|---|
| Register with valid data | Account created and session established | Live browser/database test |
| Register duplicate email | Clear conflict response | Live API test |
| Login with valid credentials | Session cookie established | Live browser test |
| Login with invalid credentials | 401 response without exposing password data | Live API test |
| Restore session after refresh | User remains signed in | Live browser test |
| Logout | Cookie cleared and protected pages blocked | Live browser test |
| Create community | Community and owner membership created | Live database test |
| Join public community | Active membership created | Live database test |
| Join private community | Membership request handled according to status | Live database test |
| Publish post as active member | Post appears in community feed | Live database test |
| Publish post without membership | API rejects unauthorized action | Live API test |
| Add comment | Comment appears under correct post | Live database test |
| Like/unlike post | Count and state update and persist | Live database test |
| Register for event | Registration is created once | Live database test |
| Submit opportunity application | Application appears for applicant | Live database test |
| Submit business listing | Listing enters review workflow | Live database test |
| Review report as admin | Report status changes | Live admin test |
| Access admin page as normal user | Access denied/redirected | Live browser test |
| Production CORS/cookies | Browser sends credentialed API requests successfully | Deployed-domain test |
| Mobile and keyboard navigation | Controls remain usable and focus visible | Manual accessibility review |

## 13.4 Accessibility and performance work

Targeted improvements in the recovery branch include:

- Visible keyboard focus indicators.
- Reduced-motion support.
- Disabled-button feedback.
- Accessible labels on post and comment input controls.
- Live announcements for interaction messages and loading feedback.
- Lazy-loaded frontend pages.
- Paginated list and feed retrieval.
- Batched comment loading for a community feed page.
- Compound indexes for common feed queries.

These are meaningful improvements, but they are not a formal WCAG conformance audit or a full performance benchmark.

---

# 14. Current Limitations and Future Development

The following distinctions are important when presenting the application.

## 14.1 Features implemented in the current source

- Registration, login, logout and session restoration.
- Basic user profile viewing and editing.
- Optional profile image upload through Cloudinary.
- Public/private communities and membership management.
- Community posts, comments and persistent likes.
- Events and event registrations.
- Business listings and administrator review.
- Opportunities and applications.
- In-app notifications and read status.
- User reports and moderation endpoints.
- Platform administration routes.
- Health/readiness endpoints and deployment configuration.

## 14.2 Planned capabilities not represented as complete modules

The original proposal and technical blueprint discussed a broader collaboration platform. The current source does not establish complete implementations for:

- Skills offered and skills sought directories or matching.
- Structured help requests and help-request workflows.
- Collaborative project workspaces, project membership and task boards.
- Direct member-to-member messaging.
- Real-time chat or WebSocket delivery.
- Real-time push notifications.
- A full analytics/reporting suite beyond the existing administrator dashboard and report management.

These should be treated as future scope unless later implementation and tests provide evidence that they have been completed.

## 14.3 Remaining verification and engineering work

- Complete live end-to-end tests against the deployed Render, Vercel and Atlas services.
- Verify production session cookie, CORS and origin-check behavior in supported browsers.
- Verify real registration, membership, post, comment, like, event and application workflows against persistent MongoDB data.
- Review all permission combinations, especially private communities, moderator actions and administrator actions.
- Conduct a full keyboard, screen-reader and responsive accessibility review.
- Add broader API integration tests for the resource modules.
- Reconcile the central API router with the team's longer-term controller/service module ownership before any structural refactor.
- Review the proposal's broader planned features and prioritize any that remain required for the academic submission.

---

# 15. Relationship to the Original Project Documents

CommunityLink has multiple planning and engineering documents. They serve different purposes and should not be treated as interchangeable.

| Document | Primary purpose | How it should be used |
|---|---|---|
| Project Proposal | Explains the problem, vision, target users, proposed scope, goals and delivery plan | Use as the original product intent and planning baseline |
| Technical Blueprint and Team Development Guide | Explains proposed architecture, folder ownership, data design, collaboration, integration, testing and deployment | Use as an engineering planning reference; compare it with the actual repository before adopting any structure |
| Complete Project Specification and Team Implementation Guide | Consolidates the implementation requirements and team execution guidance | Use as the detailed requirements and implementation reference |
| This As-Built Project Documentation | Records the current codebase architecture, features, routes, models, configuration, quality evidence and known limitations | Use as the current implementation and handover record |

The original proposal should not be rewritten as if its full scope was delivered. Instead, this document provides an honest comparison between the original vision and the current software. If the project is expanded later, update this as-built document alongside the code.

---

# 16. Git, Branching and Change Management

The repository is hosted on GitHub:

https://github.com/Quantums-meruit/CommunityLink

The recovery changes are isolated on:

`recovery/communitylink-quality-fixes`

The related pull request is:

https://github.com/Quantums-meruit/CommunityLink/pull/34

The recovery branch is intended for review before merging. The recommended workflow is:

1. Create a focused feature or fix branch.
2. Make changes without overwriting unrelated working code.
3. Run the backend tests and frontend build.
4. Open a pull request against `main`.
5. Review code and automated checks.
6. Merge only after the changes and deployment implications are understood.
7. Deploy from the intended production branch and verify the live service.

Never commit `.env` files, database credentials, JWT secrets or Cloudinary secrets.

---

# 17. Definition of Done and Release Acceptance

The project should be considered ready for a release only when the applicable items below have been verified.

## Application behavior
- [ ] Registration, login, logout and session restoration work on the deployed domains.
- [ ] Profiles can be viewed and updated.
- [ ] Public and private community visibility behaves correctly.
- [ ] Membership join, leave and moderation actions work.
- [ ] Posts, comments and likes work and persist after reload.
- [ ] Events and registrations work.
- [ ] Business submission and administrator review work.
- [ ] Opportunity creation and application workflows work.
- [ ] Notifications and report moderation work.
- [ ] Administrator access is restricted to platform administrators.

## Security and reliability
- [ ] Production secrets are configured only in service environment settings.
- [ ] MongoDB Atlas connectivity and permissions are verified.
- [ ] CORS and cookie behavior work on the actual frontend/API origins.
- [ ] Unauthorized requests are rejected by the API.
- [ ] Health and readiness endpoints return the expected results.
- [ ] Error handling and logs provide actionable diagnostics without leaking secrets.

## Quality and delivery
- [ ] Backend test suite passes.
- [ ] Frontend production build passes.
- [ ] Manual regression matrix is completed.
- [ ] Keyboard, responsive and accessibility checks are completed.
- [ ] Known limitations are documented.
- [ ] User-facing and technical documentation match the deployed version.
- [ ] Pull request review and merge are completed.
- [ ] Final deployment is verified and release evidence is retained.

---

# 18. Conclusion

CommunityLink currently provides a multi-community platform with account management, community membership, social feed interactions, events, business listings, opportunities, applications, notifications, reporting and administration. Its architecture separates the React client from the Express API and MongoDB persistence layer, with cookie-based JWT authentication and configurable cloud deployment.

The recovery branch strengthens the feed interaction flow, adds persistent likes, reduces comment-fetch overhead, improves targeted accessibility behavior, documents the API and adds automated verification. The CI result is positive, but it must not be confused with proof that every production integration and user journey has been tested.

This document is the current as-built record for the reviewed recovery branch. It should be updated whenever the implementation changes materially, and its release status should be revised only after the corresponding deployment and acceptance checks have been completed.

---

## Related repository documents

- [Repository README](../README.md)
- [Deployment Guide](./13-deployment-guide.md)
- [API Reference](./14-api-reference.md)
- [Recovery and Verification Report](../AUDIT-AND-TEST-REPORT.md)
- [GitHub Pull Request #34](https://github.com/Quantums-meruit/CommunityLink/pull/34)
