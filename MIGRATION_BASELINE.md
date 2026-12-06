# MIGRATION_BASELINE.md

## 1. Project Overview

**Project:** Smart Job Tracker (Job Portal)  
**Repository root:** `C:\Job-Portal` (git repo, branch `main`, tracking `origin/main`)  
**Purpose (as implemented):** A full-stack job portal where candidates register, browse/search jobs, apply, track application status, and use an AI job-description matcher; HR users manage job postings, review applicants, update application statuses, and view dashboard statistics.

**Migration goal (target):** Convert to a frontend-only application that runs entirely in the browser using `localStorage`, with no backend server, no database server, no Spring Boot/Java/Maven runtime, and no external database connections. **The existing frontend UI must be preserved exactly.**

**Phase 1 status:** Audit/baseline only. No application code, UI, backend, database, dependency, or configuration changes were made.

---

## 2. Current Architecture

### High-level architecture
- **Frontend:** React 19 SPA (Vite 8) in `frontend/`. Uses React Router for client routing, Axios for HTTP, and React Context for auth state. Dev server proxies `/api` to `http://localhost:8080`.
- **Backend:** Spring Boot 4.1.1 REST API in `backend/` (Java 21, Maven). Layered architecture: Controller → Service → Repository (+ DTOs, entities, security, exception handling, AI package).
- **Database:** MySQL 8.x (`smart_job_tracker`) with SQL scripts in `database/` (`schema.sql`, `seed.sql`). JPA/Hibernate with `ddl-auto: none`.
- **Auth:** Stateless JWT (HS256, jjwt 0.12.5) stored client-side in `localStorage` key `sjt.auth.token`; Bearer token attached by Axios interceptor. BCrypt password hashing on backend.
- **AI feature:** Backend integrates with a local Ollama server (`http://localhost:11434`, default model `qwen3:4b`) for candidate skill-to-job-description matching.

### Runtime/data flow
1. Browser loads React SPA.
2. `AuthProvider` restores token from `localStorage` (`sjt.auth.token`) and calls `GET /api/auth/me`.
3. UI calls REST endpoints under `/api/*` via `services/*` modules.
4. Spring Security validates JWT, enforces role rules; services enforce ownership/business rules.
5. Spring Data JPA repositories read/write MySQL.
6. AI match endpoint calls Ollama locally and returns structured match result.

---

## 3. Complete Folder Structure

```text
C:\Job-Portal\
├── .git/
├── .gitignore
├── README.md
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/jobportal/
│       │   │   ├── SmartJobTrackerApplication.java
│       │   │   ├── ai/
│       │   │   │   ├── .gitkeep
│       │   │   │   ├── AiExceptionHandler.java
│       │   │   │   ├── AiMatcherService.java
│       │   │   │   ├── InvalidAiResponseException.java
│       │   │   │   ├── OllamaClient.java
│       │   │   │   └── OllamaUnavailableException.java
│       │   │   ├── config/ (AiProperties, JwtProperties, PasswordConfig, SecurityConfig)
│       │   │   ├── controller/ (9 controllers)
│       │   │   ├── dao/ (.gitkeep only)
│       │   │   ├── dto/ (Ai/Auth/Application/Dashboard/Job/User DTOs, PagedResponse)
│       │   │   ├── entity/ (User, Job, JobApplication, Role, JobStatus, ApplicationStatus)
│       │   │   ├── exception/ (BadRequest, ForbiddenOperation, ResourceNotFound, GlobalExceptionHandler)
│       │   │   ├── repository/ (UserRepository, JobRepository, JobApplicationRepository)
│       │   │   ├── security/ (JwtService, JwtAuthFilter, AppUserDetails, UserDetailsServiceImpl, entry point/denied handler)
│       │   │   └── service/ (UserService, JobService, JobApplicationService, DashboardService)
│       │   └── resources/
│       │       └── application.yml
│       └── test/
│           ├── java/com/jobportal/ (app, ai, controller, security, service tests)
│           └── resources/application.yml
├── database/
│   ├── README.md
│   ├── schema.sql
│   └── seed.sql
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── .oxlintrc.json
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── public/
    │   └── favicon.svg
    └── src/
        ├── App.css
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/ (DashboardLayout, ErrorMessage, Footer, JobCard, LoadingSpinner, Navbar, ProtectedRoute, StatusBadge, StatusBreakdown)
        ├── constants/ (jobs.js)
        ├── context/ (AuthContext.jsx, authContextObject.js, useAuth.js)
        ├── pages/
        │   ├── LandingPage.jsx
        │   ├── LoginPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── candidate/ (AIJobMatcher.jsx, CandidateApplications.jsx, CandidateDashboard.jsx)
        │   ├── hr/ (HRDashboard.jsx, HrJobApplicants.jsx, HrJobForm.jsx, HrJobs.jsx)
        │   └── jobs/ (JobDetailPage.jsx, JobsPage.jsx)
        ├── routes/ (AppRoutes.jsx, roles.js)
        └── services/ (aiService, apiClient, applicationService, authService, dashboardService, errorUtils, jobService, tokenStore)
```

**Notes:** No top-level `package.json`; frontend is the only Node project. No frontend tests/test framework configured. Backend has Maven tests under `src/test/java`.

---

## 4. Technology Stack

### Frontend
| Area | Technology | Version / detail |
|---|---|---|
| UI framework | React | `^19.2.8` |
| DOM renderer | react-dom | `^19.2.8` |
| Routing | react-router-dom | `^7.18.4` |
| HTTP client | axios | `^1.20.0` |
| Build tool | Vite | `^8.3.0` |
| Vite React plugin | @vitejs/plugin-react | `^6.1.1` |
| Linting | oxlint | `^1.81.0` |
| Language | JavaScript (ES modules, JSX) | `"type": "module"` |
| Styling | Plain CSS (`index.css`, `App.css`) with CSS custom properties | No Tailwind/Bootstrap/CSS-in-JS library |
| Package manager | npm (lockfile present) | `package-lock.json` |

### Backend
| Area | Technology | Version / detail |
|---|---|---|
| Language | Java | 21 (`<java.version>21</java.version>`) |
| Framework | Spring Boot | 4.1.1 (parent) |
| Web | spring-boot-starter-webmvc | Boot-managed |
| Data | spring-boot-starter-data-jpa | Boot-managed |
| Validation | spring-boot-starter-validation | Boot-managed |
| Security | spring-boot-starter-security | Boot-managed |
| JWT | jjwt-api/impl/jackson | 0.12.5 |
| DB driver | mysql-connector-j (runtime) | Boot-managed |
| Build | Maven (`pom.xml`, Spring Boot Maven plugin) | Maven project |
| Test | spring-boot-starter-test, webmvc-test, spring-security-test, H2 | test scope |

### Database / external runtime
| Area | Technology | Detail |
|---|---|---|
| Database | MySQL | 8.x (per scripts/README) |
| DB name | `smart_job_tracker` | created by `schema.sql` |
| ORM | Hibernate/JPA | `ddl-auto: none`, `open-in-view: false` |
| Local AI runtime (backend feature) | Ollama | default `http://localhost:11434`, model `qwen3:4b` |

---

## 5. Frontend Architecture

### Entry/bootstrap
- `frontend/src/main.jsx`: mounts `<App />` in `StrictMode`.
- `frontend/src/App.jsx`: wraps app with `BrowserRouter` and `AuthProvider`; renders `Navbar`, `AppRoutes`, `Footer`.

### Routing
- `frontend/src/routes/AppRoutes.jsx`: declarative route table.
- `frontend/src/routes/roles.js`: role constants (`CANDIDATE`, `HR`, `ADMIN`) and role-based path helpers.
- `frontend/src/components/ProtectedRoute.jsx`: UI guard; waits for auth initialization, redirects unauthenticated users to role-appropriate login, redirects wrong-role users to their dashboard.

### State/auth
- `frontend/src/context/AuthContext.jsx`: provides `user`, `initializing`, `isAuthenticated`, `login`, `register`, `logout`.
- `frontend/src/context/authContextObject.js` + `useAuth.js`: context object/hook split.
- Session restore: if token exists in localStorage, fetches `/api/auth/me`; on failure clears token/user.

### API/data access layer
- `frontend/src/services/apiClient.js`: Axios instance (`baseURL = import.meta.env.VITE_API_URL || '/api'`), bearer-token request interceptor, normalized error shape (`ApiError` with `status`, `detail`, `message`).
- `frontend/src/services/tokenStore.js`: persists JWT in `localStorage` key `sjt.auth.token` (memory fallback on storage failure).
- Feature services: `authService.js`, `jobService.js`, `applicationService.js`, `dashboardService.js`, `aiService.js`.
- `frontend/src/services/errorUtils.js`: parses backend field-error strings (`field: message; ...`) into form field map.

### UI/components
- Layout/common: `Navbar`, `Footer`, `DashboardLayout`, `ProtectedRoute`, `LoadingSpinner`, `ErrorMessage`, `JobCard`, `StatusBadge`, `StatusBreakdown`.
- Constants/formatters: `frontend/src/constants/jobs.js` (employment types, job/application statuses, transition map, labels, salary/date formatters).

### Styling
- `frontend/src/index.css`: design tokens (colors, radii, shadows, font), base/reset, buttons/forms/alerts/badges/spinner/shared utilities.
- `frontend/src/App.css`: app shell, navbar/footer, hero/landing sections, job cards, auth, dashboard, tables, applicant cards, AI matcher, responsive breakpoints.
- Visual style: light professional SaaS palette (blue primary), card-based layout, responsive grids, sticky navbar.

### Build/config
- `frontend/vite.config.js`: React plugin, dev port 5173, proxy `/api` -> `http://localhost:8080`.
- `frontend/.env.example`: `VITE_API_URL=/api`.

---

## 6. Backend Architecture

### Entry/config
- `SmartJobTrackerApplication.java`: Spring Boot entry point.
- `application.yml`: MySQL datasource, JPA settings, server port, JWT settings, CORS origins, Ollama/AI settings.
- `SecurityConfig`: stateless JWT security, CORS, route authorization rules.
- `PasswordConfig`: password encoder bean (used by auth/user service).
- `JwtProperties` / `AiProperties`: typed config bindings.

### Layers/packages
- `controller/`: REST endpoints (auth, jobs, HR jobs, applications, candidate/HR dashboards, AI).
- `service/`: business logic (`UserService`, `JobService`, `JobApplicationService`, `DashboardService`).
- `repository/`: Spring Data JPA repositories (`UserRepository`, `JobRepository`, `JobApplicationRepository`).
- `entity/`: JPA entities + enums.
- `dto/`: request/response DTOs and `PagedResponse`.
- `security/`: JWT generation/validation/filter, user details, auth entry point / access denied handlers.
- `ai/`: `OllamaClient`, `AiMatcherService`, AI-specific exceptions/handler.
- `exception/`: global exception handler + custom exceptions.
- `dao/`: empty placeholder (`.gitkeep` only).

### Backend behaviors relevant to migration
- Public registration creates CANDIDATE only; role cannot be elevated by client.
- Login accepts username or email.
- Job browsing/search returns only PUBLISHED jobs (paged).
- HR job management is owner-scoped.
- Application creation allowed only for CANDIDATE on PUBLISHED jobs; duplicate applications blocked.
- Application withdrawal allowed only by candidate owner and only for non-terminal statuses.
- HR status updates are owner-scoped and transition-guarded.
- Dashboard endpoints aggregate counts/status breakdown/recent activity server-side.
- AI matcher calls local Ollama and parses/validates model JSON output.

---

## 7. Database Schema

Source: `database/schema.sql` (MySQL 8.x, InnoDB, utf8mb4).

### Table: `users`
| Column | Type | Null | Constraints / default |
|---|---|---|---|
| id | BIGINT | NO | PK, AUTO_INCREMENT |
| full_name | VARCHAR(100) | NO |  |
| email | VARCHAR(100) | NO | UNIQUE (`uq_users_email`) |
| username | VARCHAR(50) | NO | UNIQUE (`uq_users_username`) |
| password_hash | VARCHAR(255) | NO | BCrypt hash |
| phone | VARCHAR(15) | YES |  |
| role | VARCHAR(20) | NO | `CANDIDATE`/`HR`/`ADMIN` (enum in code) |
| active | BIT(1) | NO | default `b'1'` |
| created_at | DATETIME(6) | NO |  |

### Table: `jobs`
| Column | Type | Null | Constraints / default |
|---|---|---|---|
| id | BIGINT | NO | PK, AUTO_INCREMENT |
| title | VARCHAR(150) | NO |  |
| company | VARCHAR(150) | NO |  |
| location | VARCHAR(150) | YES |  |
| description | TEXT | NO |  |
| required_skills | VARCHAR(1000) | YES | comma-separated string in UI |
| employment_type | VARCHAR(50) | YES |  |
| salary_min | INT | YES |  |
| salary_max | INT | YES |  |
| status | VARCHAR(20) | NO | `DRAFT`/`PUBLISHED`/`CLOSED` |
| expires_at | DATE | YES |  |
| posted_by_user_id | BIGINT | NO | FK -> `users.id` (`fk_jobs_posted_by`), indexed |
| created_at | DATETIME(6) | NO |  |
| updated_at | DATETIME(6) | YES |  |

Indexes: `idx_jobs_status`, `idx_jobs_posted_by`.

### Table: `job_applications`
| Column | Type | Null | Constraints / default |
|---|---|---|---|
| id | BIGINT | NO | PK, AUTO_INCREMENT |
| job_id | BIGINT | NO | FK -> `jobs.id` (`fk_applications_job`) ON DELETE CASCADE |
| candidate_id | BIGINT | NO | FK -> `users.id` (`fk_applications_candidate`) indexed |
| cover_letter | TEXT | YES |  |
| status | VARCHAR(20) | NO | `APPLIED`/`UNDER_REVIEW`/`SHORTLISTED`/`REJECTED`/`HIRED` |
| applied_at | DATETIME(6) | NO |  |
| updated_at | DATETIME(6) | YES |  |

Constraints/indexes: unique (`job_id`,`candidate_id`) = `uq_job_candidate`; index `idx_applications_candidate`.

### Relationships / cascade
- `users (1) -> (many) jobs` via `jobs.posted_by_user_id`.
- `jobs (1) -> (many) job_applications` via `job_applications.job_id`, **ON DELETE CASCADE**.
- `users (1 candidate) -> (many) job_applications` via `job_applications.candidate_id` (no cascade in schema).
- Many-to-many logical relationship between candidates and jobs through `job_applications` with uniqueness per pair.

### Schema observations / gaps (as-is)
- No DB-level check constraints for enum values/ranges (enforced in code/validation).
- No DB-level check for `salary_min <= salary_max` (frontend form does not enforce; backend DTO validates non-negative only).
- No separate tables for resumes/documents, notifications, interviews, saved jobs, companies, or audit logs.
- No migration framework (Flyway/Liquibase) detected; schema/seed are manual SQL scripts.

---

## 8. Pages and Routes

| Route | Page/component | Access | Purpose / key UI behavior |
|---|---|---|---|
| `/` | `LandingPage` | Public | Hero search form (keyword/location -> `/jobs?…`), featured latest jobs (6), feature cards, candidate/HR CTA cards. |
| `/login` | `LoginPage` variant `candidate` | Public (redirects signed-in user to dashboard) | Candidate login form (username/email + password), registered-success notice, link to HR login/register. |
| `/hr/login` | `LoginPage` variant `hr` | Public (redirects signed-in user) | HR login form; rejects non-HR account after auth attempt. |
| `/register` | `RegisterPage` | Public (redirects signed-in user) | Candidate-only registration form with client validation; posts to register API then navigates to login. |
| `/jobs` | `JobsPage` | Public | Browse/search jobs with keyword/location/type/sort filters, URL query sync, pagination, job cards. |
| `/jobs/:jobId` | `JobDetailPage` | Public (apply requires candidate auth) | Job details, skills, salary/date metadata; apply form for candidate; login/register CTA for guests; recruiter message for HR. |
| `/candidate/dashboard` | `CandidateDashboard` | Protected `CANDIDATE` | Stat cards, status breakdown, recent/recently-updated applications, empty state + actions. |
| `/candidate/applications` | `CandidateApplications` | Protected `CANDIDATE` | Table of own applications, status badges, withdraw action for non-terminal statuses. |
| `/candidate/ai-matcher` | `AIJobMatcher` | Protected `CANDIDATE` | Skill input + job description form; calls AI match; shows score/disclaimer/matching/missing skills/suggestions/summary. |
| `/hr/dashboard` | `HRDashboard` | Protected `HR` | Stat cards, jobs/applications status breakdowns, applicants-per-job list, recent applications. |
| `/hr/jobs` | `HrJobs` | Protected `HR` | Job postings table, create/edit/applicants links, publish/close toggle, delete. |
| `/hr/jobs/new` | `HrJobForm` (create) | Protected `HR` | Create job posting form. |
| `/hr/jobs/:jobId/edit` | `HrJobForm` (edit) | Protected `HR` | Edit existing posting (loads owned job). |
| `/hr/jobs/:jobId/applicants` | `HrJobApplicants` | Protected `HR` | Applicant cards, cover letters, status transition dropdown constrained by allowed transitions. |
| `*` | `NotFoundPage` | Public | 404 page with links home/candidate login. |

### Navigation/layout structure
- **Global navbar:** brand, Home, Browse Jobs; guest actions (Candidate Login, HR Login, Register) or signed-in user badge/name + dashboard link + logout.
- **Footer:** brand/tagline, Candidates links, Recruiters links, copyright/stack note.
- **Dashboard layout (candidate/HR pages):** left sidebar with signed-in user + role badge + nav links; main content header + page body.

---

## 9. API Endpoint Inventory

| # | Method | URL | Controller#method | Auth/role | Request params/body | Response | DB operations | Frontend consumer(s) | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/auth/register` | `AuthController#register` | Public | Body: `RegisterCandidateRequest` (`fullName`, `email`, `username`, `password`, `phone?`) | `201` + `UserResponse` | User uniqueness checks, insert user (CANDIDATE) | `authService.register` (RegisterPage) | Active |
| 2 | POST | `/api/auth/login` | `AuthController#login` | Public | Body: `LoginRequest` (`username` [or email], `password`) | `200` + `LoginResponse` (`token`, `tokenType`, `expiresIn`, `user`) | Read user/authenticate, no write | `authService.login` (AuthContext/LoginPage) | Active |
| 3 | GET | `/api/auth/me` | `AuthController#me` | Authenticated | Bearer token | `200` + `UserResponse` | Read user by ID | `authService.fetchCurrentUser` (AuthContext restore) | Active |
| 4 | GET | `/api/jobs` | `JobController#browse` | Public | Query: `keyword?`, `location?`, `type?`, `page=0`, `size=9`, `sort=newest` | `200` + `PagedResponse<JobResponse>` | Read/search published jobs (paged) | `jobService.searchJobs` (LandingPage, JobsPage) | Active |
| 5 | GET | `/api/jobs/search` | `JobController#search` | Public | Same as `/api/jobs` | `200` + `PagedResponse<JobResponse>` | Same as `/api/jobs` | No direct frontend call found (frontend uses `/api/jobs`) | Active (duplicate/alias) |
| 6 | GET | `/api/jobs/{jobId}` | `JobController#get` | Public | Path: `jobId` | `200` + `JobResponse` (PUBLISHED only) | Read job by ID + status check | `jobService.getJob` (JobDetailPage) | Active |
| 7 | POST | `/api/jobs` | `JobController#create` | HR | Body: `CreateJobRequest` | `201` + `JobResponse` | Insert job (owner = current HR) | `jobService.createJob` (HrJobForm) | Active |
| 8 | PUT | `/api/jobs/{jobId}` | `JobController#update` | HR (owner enforced in service) | Path: `jobId`; Body: `UpdateJobRequest` | `200` + `JobResponse` | Read job, ownership check, update job | `jobService.updateJob` (HrJobForm, HrJobs publish/close) | Active |
| 9 | DELETE | `/api/jobs/{jobId}` | `JobController#delete` | HR (owner enforced in service) | Path: `jobId` | `204` | Read job, ownership check, delete job (applications cascade in DB) | `jobService.deleteJob` (HrJobs) | Active |
| 10 | GET | `/api/hr/jobs` | `HrJobController#list` | HR | Bearer token | `200` + `JobResponse[]` | Read jobs by postedByUserId | `jobService.listMyJobs` (HrJobs) | Active |
| 11 | GET | `/api/hr/jobs/{jobId}` | `HrJobController#get` | HR (owner enforced) | Path: `jobId` | `200` + `JobResponse` (any status) | Read job + ownership check | `jobService.getMyJob` (HrJobForm edit, HrJobApplicants) | Active |
| 12 | POST | `/api/jobs/{jobId}/applications` | `ApplicationController#apply` | CANDIDATE | Path: `jobId`; Body optional: `CreateApplicationRequest` (`coverLetter?`) | `201` + `ApplicationResponse` | Read job, validate published/not expired/duplicate, insert application | `applicationService.applyToJob` (JobDetailPage) | Active |
| 13 | GET | `/api/applications/{applicationId}` | `ApplicationController#get` | Authenticated; service allows candidate owner or owning HR | Path: `applicationId` | `200` + `ApplicationResponse` | Read application + job + user checks | `applicationService.getApplication` (no UI usage found) | Active but unused by current UI |
| 14 | DELETE | `/api/applications/{applicationId}` | `ApplicationController#withdraw` | CANDIDATE (owner enforced) | Path: `applicationId` | `204` | Read application, ownership/status checks, delete | `applicationService.withdrawApplication` (CandidateApplications) | Active |
| 15 | GET | `/api/candidates/applications` | `CandidateApplicationController#list` | CANDIDATE | Bearer token | `200` + `ApplicationResponse[]` | Read candidate applications (joined/enriched) | `applicationService.listMyApplications` (CandidateApplications) | Active |
| 16 | GET | `/api/hr/jobs/{jobId}/applications` | `HrApplicationController#applicants` | HR (owner enforced) | Path: `jobId` | `200` + `ApplicationResponse[]` | Read job ownership + applications for job | `applicationService.listJobApplications` (HrJobApplicants) | Active |
| 17 | PATCH | `/api/hr/applications/{applicationId}/status` | `HrApplicationController#updateStatus` | HR (owner enforced) | Path: `applicationId`; Body: `UpdateApplicationStatusRequest` (`status`) | `200` + `ApplicationResponse` | Read application/job, ownership + transition validation, update status | `applicationService.updateApplicationStatus` (HrJobApplicants) | Active |
| 18 | GET | `/api/candidates/dashboard` | `CandidateDashboardController#dashboard` | CANDIDATE | Bearer token | `200` + `CandidateDashboardResponse` | Aggregate/count/read candidate applications | `dashboardService.getCandidateDashboard` (CandidateDashboard) | Active |
| 19 | GET | `/api/hr/dashboard` | `HrDashboardController#dashboard` | HR | Bearer token | `200` + `HrDashboardResponse` | Aggregate/count/read HR jobs/applications | `dashboardService.getHrDashboard` (HRDashboard) | Active |
| 20 | POST | `/api/ai/match` | `AiController#match` | CANDIDATE | Body: `MatchRequest` (`skills[]`, `jobDescription`) | `200` + `MatchResponse` (`matchingSkills`, `missingSkills`, `improvementSuggestions`, `summary`, `matchScore`, `matchScoreNote`) | No DB write; calls local Ollama HTTP API | `aiService.matchJob` (AIJobMatcher) | Active (external AI dependency) |

### API notes
- `GET /api/jobs` and `GET /api/jobs/search` are functionally equivalent in controller/service.
- No endpoint exists for profile update, password reset, file upload/download, notifications, saved jobs, interviews, or admin management.
- Error shape from backend is consumed as `detail` by frontend (`apiClient.toApiError`).

---

## 10. API-to-Frontend Dependency Mapping

| Frontend service method | API call | UI consumers | Notes |
|---|---|---|---|
| `authService.login` | `POST /api/auth/login` | `AuthContext.login` -> `LoginPage` | Stores token then sets user from response. |
| `authService.register` | `POST /api/auth/register` | `RegisterPage` | Candidate-only registration. |
| `authService.fetchCurrentUser` | `GET /api/auth/me` | `AuthContext` session restore | Runs on load when token exists. |
| `jobService.searchJobs` | `GET /api/jobs` | `LandingPage`, `JobsPage` | Public browse/search; landing requests latest 6. |
| `jobService.getJob` | `GET /api/jobs/{id}` | `JobDetailPage` | Published job detail only. |
| `jobService.listMyJobs` | `GET /api/hr/jobs` | `HrJobs` | HR-owned postings (all statuses). |
| `jobService.getMyJob` | `GET /api/hr/jobs/{id}` | `HrJobForm` (edit), `HrJobApplicants` | Owner-scoped job fetch. |
| `jobService.createJob` | `POST /api/jobs` | `HrJobForm` | Create posting. |
| `jobService.updateJob` | `PUT /api/jobs/{id}` | `HrJobForm`, `HrJobs` | Full update used for edits and status toggles. |
| `jobService.deleteJob` | `DELETE /api/jobs/{id}` | `HrJobs` | Deletes posting. |
| `applicationService.applyToJob` | `POST /api/jobs/{jobId}/applications` | `JobDetailPage` | Candidate apply with optional cover letter. |
| `applicationService.getApplication` | `GET /api/applications/{id}` | None found | Service method exists but no current page calls it. |
| `applicationService.withdrawApplication` | `DELETE /api/applications/{id}` | `CandidateApplications` | Candidate withdraw. |
| `applicationService.listMyApplications` | `GET /api/candidates/applications` | `CandidateApplications` | Candidate application list. |
| `applicationService.listJobApplications` | `GET /api/hr/jobs/{jobId}/applications` | `HrJobApplicants` | HR applicant list for owned job. |
| `applicationService.updateApplicationStatus` | `PATCH /api/hr/applications/{id}/status` | `HrJobApplicants` | HR status transition. |
| `dashboardService.getCandidateDashboard` | `GET /api/candidates/dashboard` | `CandidateDashboard` | Candidate stats + recent activity. |
| `dashboardService.getHrDashboard` | `GET /api/hr/dashboard` | `HRDashboard` | HR stats + recent activity. |
| `aiService.matchJob` | `POST /api/ai/match` | `AIJobMatcher` | Candidate AI skill match. |

### Direct backend dependencies by screen
- **LandingPage:** jobs list.
- **JobsPage:** jobs search.
- **JobDetailPage:** job detail, apply.
- **Login/Register:** auth login/register.
- **All protected pages:** auth session restore (`/me`) indirectly via `AuthProvider`.
- **CandidateDashboard:** candidate dashboard.
- **CandidateApplications:** list + withdraw applications.
- **AIJobMatcher:** AI match.
- **HRDashboard:** HR dashboard.
- **HrJobs:** list/update/delete jobs.
- **HrJobForm:** get/create/update HR job.
- **HrJobApplicants:** get HR job + list applications + update application status.

---

## 11. Authentication and Authorization

### Current implementation (actual)
- **Auth model:** Stateless JWT bearer auth.
- **Login:** `POST /api/auth/login` with `username` (username or email accepted by backend) + `password`; returns token + user.
- **Registration:** `POST /api/auth/register` candidate-only; backend assigns `CANDIDATE` role.
- **Current user restore:** frontend stores token in localStorage (`sjt.auth.token`) and calls `GET /api/auth/me` on startup.
- **Token transport:** Axios request interceptor adds `Authorization: Bearer <token>`.
- **Logout:** frontend-only logout (`clearToken()` + clear user state); no backend logout endpoint.
- **Password handling:** backend hashes passwords with BCrypt; plaintext passwords never stored. Frontend does not persist passwords.
- **Session persistence:** browser localStorage token; in-memory fallback only if storage unavailable.
- **Token validation:** backend validates signature, issuer, expiry, subject; user details loaded from DB and checked active.

### Authorization rules
- **Public:** `/api/auth/register`, `/api/auth/login`, published job browse endpoints (`GET /api/jobs`, `/api/jobs/search`, `/api/jobs/{id}`), CORS preflight, `/error`.
- **Authenticated (any role):** `GET /api/auth/me`, `GET /api/applications/{id}` (further restricted by service to application candidate owner or job owner HR).
- **CANDIDATE role:** apply to job, list own applications, withdraw own application, candidate dashboard, AI match.
- **HR role:** create/update/delete jobs, HR job list/detail, HR applicant list, HR application status update, HR dashboard.
- **ADMIN role:** reserved (`/api/admin/**` rule exists) but no admin controllers/endpoints implemented.
- **Ownership checks (service layer):** HR can only access/manage own jobs/applicants; candidate can only access/withdraw own applications.

### Frontend route guards
- `ProtectedRoute` blocks unauthenticated access and wrong-role access in UI.
- Backend remains the real enforcement point in current architecture.

### Account recovery / profile / password reset
- No password reset, forgot-password, email verification, profile edit, account deletion, or refresh-token endpoints/UI found.

### Migration impact (for later phases)
- JWT + BCrypt verification currently depends on backend.
- For localStorage-only migration, auth must be simulated client-side (explicitly in a later phase) while preserving UX and role-based access behavior.
- Existing seeded HR login and candidate login must remain usable after migration.

---

## 12. Data Entities and Relationships

### Entity: User (`users`)
- **Fields:** `id`, `fullName`, `email` (unique), `username` (unique), `passwordHash`, `phone`, `role`, `active`, `createdAt`.
- **Roles:** `CANDIDATE`, `HR`, `ADMIN`.
- **Used by:** auth, job ownership, candidate applications, dashboards.

### Entity: Job (`jobs`)
- **Fields:** `id`, `title`, `company`, `location`, `description`, `requiredSkills` (string), `employmentType`, `salaryMin`, `salaryMax`, `status`, `expiresAt`, `postedByUserId`, `createdAt`, `updatedAt`.
- **Status enum:** `DRAFT`, `PUBLISHED`, `CLOSED`.
- **Ownership:** `postedByUserId -> users.id`.

### Entity: JobApplication (`job_applications`)
- **Fields:** `id`, `jobId`, `candidateId`, `coverLetter`, `status`, `appliedAt`, `updatedAt`.
- **Status enum:** `APPLIED`, `UNDER_REVIEW`, `SHORTLISTED`, `REJECTED`, `HIRED`.
- **Ownership:** belongs to candidate and job.
- **Uniqueness:** one application per candidate per job.

### Relationships
- **User (HR) 1..* Job**.
- **User (Candidate) 1..* JobApplication**.
- **Job 1..* JobApplication**.
- **Candidate *..* Job (through JobApplication)**.

### Cascading/consistency behavior
- DB: deleting a job cascades to its applications (`ON DELETE CASCADE`).
- Service logic: duplicate application prevented; application withdrawal blocked for terminal statuses.
- No soft-delete fields; deletions are hard deletes.

---

## 13. Business Logic and Validation Rules

### User/auth
- Register request requires: full name, valid email, username 3-50, password 8-100; phone optional.
- Email/username uniqueness enforced (backend; DB unique constraints also exist).
- Registration always creates role `CANDIDATE` (client cannot set HR/ADMIN).
- Login accepts username or email; bad credentials return invalid-credentials error.
- Authenticated `/me` returns current user profile.

### Jobs
- Create job (HR): requires title, company, description; optional location/requiredSkills/employmentType/salaryMin/salaryMax/expiresAt/status.
- Default job status on create: `DRAFT` when not provided.
- Salary validation: min/max cannot be negative; if both present, min cannot exceed max.
- Expiry validation: cannot be in past on create/update.
- Update job (HR owner only): partial update; blank title/company/description rejected.
- Delete job (HR owner only): hard delete.
- Public browse/search (`/api/jobs`): only `PUBLISHED` jobs; supports keyword (title/company/requiredSkills), location contains, employment type exact match, sort (`newest` default, `oldest`, `title`, `title_desc`), pagination.
- Public job detail: only `PUBLISHED` job visible.

### Applications
- Apply (candidate only): job must exist and be `PUBLISHED`; cannot apply to expired job (`expiresAt` before today); cannot apply twice to same job.
- Cover letter max 2000 chars.
- Application status starts as `APPLIED`.
- Candidate can list own applications.
- Candidate can withdraw own application only when status is not terminal (`REJECTED`/`HIRED`); withdrawal deletes the application record.
- HR can list applicants for own job only.
- HR can get application detail only if HR owns the job (candidate owner also allowed).
- HR status update allowed transitions:
  - `APPLIED` -> `UNDER_REVIEW`, `SHORTLISTED`, `REJECTED`
  - `UNDER_REVIEW` -> `SHORTLISTED`, `REJECTED`, `HIRED`
  - `SHORTLISTED` -> `UNDER_REVIEW`, `REJECTED`, `HIRED`
  - `REJECTED` -> none
  - `HIRED` -> none
- Invalid transitions are rejected with bad-request errors.

### Dashboards
- Candidate dashboard (current user): total, under review, shortlisted, offers (`HIRED` count), status breakdown across all application statuses (zero-filled), recent applications (by appliedAt), recently updated applications (by updatedAt, non-null updatedAt).
- HR dashboard (current user): total jobs, published jobs, draft jobs, closed jobs, total applicants across owned jobs, jobs-by-status breakdown (zero-filled), applications-by-status breakdown (zero-filled), applicants per job, recent applications.
- Dashboards return zero/empty structures when no data.

### AI matcher
- Candidate-only endpoint/UI.
- Input: `skills` array + `jobDescription` string.
- Validation: at least 1 skill, max 50 skills, each skill max 100 chars; description required, max 4000 chars.
- Frontend dedupes skills case-insensitively before submit and shows validation messages.
- Output: `matchScore` (0-100), matching/missing skills, suggestions, summary, disclaimer note.
- Backend calls local Ollama; unavailable model/server -> service unavailable; invalid model output -> bad gateway/invalid AI response handling.

### Frontend UX/business-rule cues to preserve
- Login pages are role-specific and reject signing into the wrong portal type.
- Candidate registration is public; HR registration is not available in UI.
- Job detail apply CTA changes by auth state/role.
- Application status labels and badge colors are mapped in UI constants/components.
- HR job form uses partial payload construction (salary/date only sent when present).

---

## 14. Existing Seed Data

Source: `database/seed.sql`.

### Seed users
| Role | Full name | Username | Email | Password (documented dev credential) | Phone | Active |
|---|---|---|---|---|---|---|
| HR | Hiring Manager | `hrmanager` | `hr@smartjobtracker.com` | `Hr@12345` | `+10000000001` | true |
| CANDIDATE | Jane Candidate | `janec` | `jane@example.com` | `Candidate@123` | `+10000000002` | true |

Password hashes are BCrypt hashes in SQL; plaintext passwords are only documented in README/seed comments.

### Seed jobs (owned by `hrmanager`)
| Title | Company | Location | Type | Salary | Status | Expires | Skills |
|---|---|---|---:|---:|---|---|---|
| Backend Java Developer | TechNova | Remote | FULL_TIME | 70000-110000 | PUBLISHED | CURDATE()+30 days | Java, Spring Boot, JPA, MySQL, REST |
| React Frontend Developer | TechNova | Bengaluru, India | FULL_TIME | 60000-95000 | PUBLISHED | CURDATE()+21 days | JavaScript, React, Vite, CSS, REST |
| QA Engineer Intern | TechNova | Hybrid | INTERNSHIP | null | DRAFT | CURDATE()+45 days | Testing, Selenium, SQL, Attention to detail |

### Seed application
- Candidate: `janec`
- Job: `Backend Java Developer` (TechNova)
- Status: `APPLIED`
- Cover letter: `"I have built several Spring Boot REST services and would love to contribute to the hiring platform."`

### Seed behavior
- Uses `INSERT ... ON DUPLICATE KEY UPDATE` / `WHERE NOT EXISTS` / duplicate-key-safe application insert.
- HR account is intended to be seeded directly (not public registration).

---

## 15. Existing Tests

### Frontend
- **No frontend automated tests found.**
- No Jest/Vitest/Playwright/Cypress config or test scripts in `frontend/package.json`.
- Available frontend scripts: `dev`, `build`, `lint` (`oxlint`), `preview`.

### Backend (JUnit/Spring Boot test stack, Maven)
Located under `backend/src/test/java/com/jobportal`:
- `SmartJobTrackerApplicationTests.java` (context smoke test)
- Controller tests: `AuthControllerTest`, `JobControllerTest`, `ApplicationControllerTest`, `DashboardControllerTest`, `AiControllerTest`
- Service tests: `UserServiceTest`, `JobServiceTest`, `JobApplicationServiceTest`, `DashboardServiceTest`
- Security tests: `JwtServiceTest`, `SeedCredentialsTest`
- AI tests: `AiMatcherServiceTest`, `OllamaClientTest`
- Test config: `backend/src/test/resources/application.yml` (H2 / test settings)

### Test execution note
- Not executed during Phase 1 audit (audit-only phase; no code changes requested). Existing test presence was inventoried only.

---

## 16. UI Preservation Requirements

The following are mandatory for all future migration phases:

1. **Do not redesign the UI.** Keep the same visual structure, screens, and component composition.
2. **Do not restyle.** Preserve colors, typography, spacing, radii, shadows, and CSS class-driven appearance.
3. **Do not replace component patterns** (cards, tables, badges, panels, forms, navbar/footer/dashboard layout) with different UI designs.
4. **Do not remove pages or navigation paths.** Keep all existing routes and user flows reachable.
5. **Do not break responsiveness or animations** (mobile navbar behavior, layouts, spinner animation, existing transitions).
6. **Do not alter form fields/labels/validation UX** unless strictly required to preserve existing behavior without backend.
7. **Keep user workflows intact** for candidate and HR journeys (browse/search/detail/apply/track/withdraw, HR post/edit/publish/close/delete/review/status update, dashboards, AI matcher).
8. **Only internal data-access/integration code should change** (API services -> localStorage services) except minimal glue needed for functional parity.
9. **Do not introduce UI dependencies/framework swaps** (no Tailwind/Bootstrap/component library rewrite).
10. **Preserve route URLs** to avoid breaking existing navigation/bookmarks.

### UI inventory snapshot (must remain recognizable)
- Public: landing hero search + featured jobs + features + CTA cards; jobs list/filter/pagination; job detail/apply; login/register/not-found.
- Candidate: dashboard stats/breakdowns/recent lists; applications table/withdraw; AI matcher form/results/disclaimer.
- HR: dashboard stats/breakdowns/recent lists; jobs table/actions; job create/edit form; applicants list/status transition controls.
- Shared: sticky navbar, footer, dashboard sidebar layout, badges/chips, alerts, loading/empty states.

---

## 17. Active and Obsolete Dependencies

### Active (current runtime/use)
**Frontend**
- `react`, `react-dom`: core UI runtime.
- `react-router-dom`: routing/navigation/guards.
- `axios`: API client.
- `vite`, `@vitejs/plugin-react`: dev/build.
- `oxlint`: lint script.

**Backend (current app)**
- Spring Boot web/data/validation/security starters.
- `jjwt-*`: JWT auth.
- `mysql-connector-j`: MySQL connectivity.
- Jackson (via Boot/JJWT Jackson): JSON processing.
- Spring Boot Maven plugin.

**Database/runtime**
- MySQL 8.x server (required).
- Ollama local server/model (required for AI matcher feature).

### Potentially obsolete after frontend-only migration (do NOT remove in Phase 1)
- Entire `backend/` Maven/Spring Boot stack (controllers, services, repos, security, AI server integration).
- `database/` SQL scripts and MySQL runtime dependency.
- Frontend backend-coupling dependencies/config:
  - `axios` (can be replaced by local service layer; removal only after migration/cleanup phase).
  - `frontend/src/services/apiClient.js` and API endpoint assumptions.
  - `vite.config.js` proxy to `http://localhost:8080`.
  - `VITE_API_URL` usage for backend API.
- JWT-specific client storage semantics tied to backend token format (storage key may remain, but meaning changes to local session).

### Unclear / verify before removal later
- `ollama`-related product expectation: AI matcher currently depends on local Ollama through backend. A frontend-only app cannot keep the same local-server integration without a backend/proxy; replacement strategy must be decided (local deterministic matcher, WebLLM, or explicit feature fallback) while preserving UI.
- `dao/` package is empty but harmless; backend removal will subsume it.
- `.gitkeep` files are placeholders; harmless.

---

## 18. Proposed localStorage Architecture

**Design only (no implementation in Phase 1).** Proposed to fit the existing data model and UI flows.

### Storage keys (namespaced + versioned)
- `sjt:v1:meta` -> `{ schemaVersion: 1, app: "smart-job-tracker", createdAt, updatedAt }`
- `sjt:v1:users` -> array of user records
- `sjt:v1:jobs` -> array of job records
- `sjt:v1:applications` -> array of application records
- `sjt:v1:session` -> `{ userId, role, username, loginAt, expiresAt? }` (replaces JWT session semantics)
- `sjt:v1:seed-applied` -> boolean/marker for safe one-time seed initialization

Optional future keys (only if needed): `sjt:v1:ui` (non-critical preferences), `sjt:v1:documents` (metadata). Avoid storing large binaries unless required.

### Schema/versioning
- Include `schemaVersion` in `meta` and validate on boot.
- Add lightweight migration function map (`v1 -> v2`) for future changes.
- Never hard-reset storage on parse/version issues; fall back to safe defaults and preserve recoverable raw data where possible.

### Data model (localStorage)
- **users:** `{ id, fullName, email, username, passwordHash|password (migration decision), phone, role, active, createdAt }`
  - *Migration note:* backend currently uses BCrypt hashes. Browser-only app cannot verify BCrypt without adding a dependency; Phase 2+ must choose a compatible approach (e.g., keep seeded hash format and use a small JS BCrypt verifier, or migrate to Web Crypto hash with one-time upgrade path) while keeping login UX the same.
- **jobs:** match existing API shape (`id`, `title`, `company`, `location`, `description`, `requiredSkills`, `employmentType`, `salaryMin`, `salaryMax`, `status`, `expiresAt`, `postedByUserId`, `createdAt`, `updatedAt`).
- **applications:** `{ id, jobId, candidateId, candidateName?, coverLetter, status, appliedAt, updatedAt }` but keep API-facing response shape assembled by service/repository.

### Storage manager
- Single `storage` utility module (proposed: `frontend/src/services/storage.js` or similar) responsible for:
  - `get(key)`, `set(key, value)`, `remove(key)`
  - safe JSON parse/stringify
  - namespace/prefix handling
  - schema version check
  - optional in-memory fallback when localStorage unavailable
  - centralized error handling/logging

### Repository layer (browser data access)
- `userRepository`: find by id/email/username, create candidate, authenticate credentials.
- `jobRepository`: list/search/paginate published jobs, list by HR owner, get by id, create/update/delete.
- `applicationRepository`: create/list by candidate/list by job/get by id/update status/delete.
- Repositories return plain objects cloned from storage to avoid accidental mutation.

### Service layer (replace backend contracts)
- Keep existing service function names/signatures where possible (`authService`, `jobService`, `applicationService`, `dashboardService`, `aiService`) to minimize UI changes.
- Services enforce current business rules currently in backend:
  - registration validation/uniqueness
  - role checks/ownership checks
  - job visibility (`PUBLISHED` only for public)
  - duplicate application prevention
  - expiry checks
  - status transition rules
  - dashboard aggregations and zero-filled breakdowns
- Return the same response shapes used by UI (`PagedResponse`, dashboard response shapes, application/job/user DTO shapes).

### Initialization / seed strategy
- On first load, if `sjt:v1:meta`/collections missing, initialize from a built-in seed module mirroring `database/seed.sql` data.
- Do **not** overwrite existing collections when keys already exist.
- Seed IDs should be stable and non-colliding (numeric IDs preferred to match current route params and `Long`-style IDs).
- Preserve seeded HR and candidate credentials and sample jobs/application.

### ID generation
- Use monotonic numeric IDs stored in meta (`nextUserId`, `nextJobId`, `nextApplicationId`).
- Avoid collisions by incrementing atomically in storage manager/service transaction-like helper.

### Validation & error handling
- Reuse existing frontend field validation where present.
- Add service-level validation mirroring backend messages/rules for parity (e.g., duplicate apply, invalid transition, expired job).
- Preserve `ApiError`-like thrown shape (`status`, `detail`, `message`) so existing UI error handling continues to work.

### Auth/session persistence (frontend-only)
- Store active session in `sjt:v1:session` (and optionally keep `sjt.auth.token` for backward compatibility if needed by code paths, but migrate semantics).
- `fetchCurrentUser()` reads session + user record.
- Logout clears session only (not domain data).
- Route guards continue using `AuthContext` shape.

### Relationships / integrity
- Enforce FK-like integrity in services/repositories:
  - job.postedByUserId must exist and be HR
  - application.jobId/candidateId must exist
  - unique (jobId, candidateId)
  - deleting job removes related applications (to mimic DB cascade)

### File/document storage strategy
- Current app has **no resume/document upload feature** and no file fields.
- If future support is needed, store metadata in localStorage and file blobs in IndexedDB; avoid large base64 payloads in localStorage.

### Testing strategy (proposed)
- Add frontend unit tests for storage/repository/service rules (Vitest recommended) without changing UI.
- Prioritize parity tests: auth, job search filters/pagination, apply duplicate/expiry, withdraw rules, HR ownership, status transitions, dashboard aggregations.
- Keep UI snapshot/structure unchanged; run existing backend tests unchanged until backend removal phase.

---

## 19. Eight-Phase Migration Roadmap

| Phase | Work | Status |
|---|---|---|
| 1 | Project Audit & Migration Baseline | Completed (this document) |
| 2 | localStorage Architecture | Pending approval |
| 3 | Backend API Replacement | Pending approval |
| 4 | Authentication Migration | Pending approval |
| 5 | Feature Completion & Data Migration | Pending approval |
| 6 | Backend & Database Removal | Pending approval |
| 7 | Codebase Cleanup & Configuration | Pending approval |
| 8 | Testing & Final Verification | Pending approval |

**Execution rule:** Complete each phase separately. Never start a later phase without explicit approval.

### Proposed phase details (for reference)
- **Phase 2:** Implement storage manager, schema/versioning, seed initialization, repository modules; no UI changes.
- **Phase 3:** Replace `apiClient`/service network calls with localStorage-backed services preserving response shapes.
- **Phase 4:** Migrate login/register/me/logout/session persistence to local data; preserve role-based UX.
- **Phase 5:** Ensure all features work end-to-end (jobs/applications/dashboards/AI matcher replacement or local equivalent), migrate/seed existing data safely.
- **Phase 6:** Remove backend/database runtime dependencies and files after parity confirmed.
- **Phase 7:** Clean configs/scripts/docs; remove dead API/proxy config; keep UI unchanged.
- **Phase 8:** Test all workflows, responsiveness, persistence, edge cases; final verification report.

---

## 20. Risks and Unresolved Questions

### Risks
1. **UI regression risk:** service-layer refactor may accidentally alter loading/error states or data shapes; must keep contracts identical.
2. **Auth parity risk:** backend uses BCrypt + JWT; browser-only auth must preserve existing seeded credentials and role behavior.
3. **Password security tradeoff:** localStorage-only auth means credentials/session data are client-accessible; acceptable only for demo/local app.
4. **Data loss/reset risk:** naive initialization could overwrite existing localStorage data; initialization must be non-destructive.
5. **ID/relationship drift:** inconsistent ID generation can break routes (`/jobs/:jobId`, edit/applicants pages) and joins.
6. **AI matcher dependency:** current feature depends on Ollama via backend. Pure frontend cannot call Ollama the same way without CORS/proxy/backend; feature parity decision needed.
7. **Date/time semantics:** backend uses server/local timestamps and `LocalDate` expiry checks; client-side logic must match (especially expiry comparisons).
8. **Pagination/search parity:** current search/sort/paging is backend-driven; local implementation must match filters/sort behavior.
9. **Duplicate API path alias:** `/api/jobs` and `/api/jobs/search` both exist; local replacement should support current frontend path usage (`/api/jobs`).
10. **No frontend automated tests:** increases regression risk during migration; manual verification will be critical.

### Unresolved questions (to confirm before later phases)
1. **AI matcher in frontend-only mode:** should it be (a) kept with a local-browser-only mock/deterministic scorer, (b) kept but disabled with existing UI-friendly messaging, or (c) integrated with browser AI runtime? (Current UI expects real match response shape.)
2. **Credential handling:** should seeded BCrypt hashes be preserved via a JS verifier, or should passwords be re-encoded in a browser-safe format with transparent migration?
3. **Existing user-created data migration:** is there any real production/local data outside seed SQL that must be imported, or is seed-only initialization sufficient?
4. **Session expiration:** current JWT expires (120 min default). Should local session mimic expiry or remain persistent until logout?
5. **ID format:** keep numeric IDs (recommended) or switch to UUIDs (would still work but should be validated against routes/UI assumptions)?
6. **`/api/applications/{id}` unused method:** keep service method for parity/future use or remove during cleanup phase?
7. **Should `/api/jobs/search` alias be retained internally** for parity even though UI does not call it?

### Safe migration assumptions (if unanswered)
- Preserve all visible UI and route behavior.
- Keep seeded demo accounts/jobs/application available on first run.
- Use numeric IDs and existing response shapes.
- Do not delete/overwrite existing localStorage keys outside the app namespace.

---

## Phase 1 Audit Notes (Evidence)

- Audited root structure, frontend/backend/database folders, configs, routes, services, components, pages, entities/DTOs/controllers/security config, SQL schema/seed, README, and tests.
- Git state at audit start: `main...origin/main`, no local file changes (`git status --short --branch` clean except branch line).
- No application code or UI files were modified during this phase.
