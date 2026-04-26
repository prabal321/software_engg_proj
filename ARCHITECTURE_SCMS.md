# Smart Campus Management System (SCMS)
## High-Level and Low-Level Architecture

**Version:** 1.0  
**Date:** 6 April 2026

## 1. High-Level Architecture (HLA)

### 1.1 Architecture Style
SCMS follows a layered web architecture:
- Presentation Layer (React frontend)
- Application/API Layer (Node.js + Express backend)
- Data Layer (Supabase PostgreSQL + Supabase Auth)

### 1.2 High-Level Components
- Frontend Client (React + Vite)
  - Role-based UI for Student, Instructor, and FA/Admin-like users
  - Authentication state handling in browser storage
  - API communication using fetch-based utility layer
- Backend Service (Express)
  - Route-based modules by domain and role
  - JWT validation middleware
  - Role authorization middleware using profile role lookup
  - Business logic and orchestration for course, enrollment, attendance, and records
- Supabase Platform
  - Auth (sign in, token issuance, user identity)
  - PostgreSQL tables (profiles, students, enrollments, assignments, system settings, etc.)
  - Data persistence and query execution

### 1.3 High-Level Deployment View
- Browser runs frontend bundle
- Frontend calls backend REST endpoints
- Backend validates user token and role
- Backend executes Supabase queries
- JSON responses return to frontend dashboards

### 1.4 High-Level Interaction Flow
1. User accesses SCMS UI and logs in.
2. Frontend sends credentials to backend auth endpoint.
3. Backend authenticates via Supabase Auth and returns access token + role.
4. Frontend stores auth state and renders role dashboard.
5. Feature calls from dashboard include Bearer token.
6. Backend middleware validates token and role before route logic.
7. Route handler reads/writes data in Supabase and returns response.

### 1.5 High-Level Diagram
```mermaid
flowchart LR
    U[User Browser] --> F[Frontend: React/Vite]
    F -->|REST + Bearer Token| B[Backend: Node.js/Express]
    B --> M1[Auth Middleware]
    M1 --> M2[Role Middleware]
    M2 --> R[Route Handlers]
    R --> S[(Supabase PostgreSQL)]
    R --> A[Supabase Auth]
    S --> R
    A --> R
    R --> F
```

## 2. Low-Level Architecture (LLA)

### 2.1 Frontend Low-Level Design

#### 2.1.1 Entry and Composition
- main entry: frontend/src/main.jsx
- root app shell: frontend/src/App.jsx
- authentication helper: frontend/src/auth.js
- HTTP helper: frontend/src/api.js

#### 2.1.2 UI Module Breakdown
- pages
  - Login.jsx
  - Signup.jsx
- dashboards
  - InstructorDashboard.jsx
  - FADashboard.jsx
  - student/StudentDashboard.jsx
  - student/StudentDashboardLayout.jsx
  - student/StudentCurrentSemester.jsx
  - student/StudentAcademicRecord.jsx

#### 2.1.3 Frontend Runtime Flow
1. App restores token/role from localStorage.
2. Unauthenticated users see choice/login/signup flow.
3. On successful login, role is saved and dashboard switches by role.
4. apiRequest injects Authorization header when token exists.
5. Dashboard modules call backend endpoints and render returned JSON.

### 2.2 Backend Low-Level Design

#### 2.2.1 Core Bootstrapping
- server bootstrap: server/src/index.js
- env loading: server/src/env.js
- supabase client: server/src/supabaseClient.js

Boot order and middleware:
1. Environment variables are loaded first.
2. Express app initializes CORS + JSON body parsing.
3. Public and protected routes are mounted by domain.

#### 2.2.2 Middleware Stack
- auth middleware: server/src/middleware/auth.js
  - Extracts Bearer token
  - Validates token using Supabase auth.getUser(token)
  - Populates req.user
- role middleware: server/src/middleware/roles.js
  - Reads role from profiles table using req.user.id
  - Allows/denies based on required roles
  - Adds req.user.role for downstream handlers

#### 2.2.3 Route Modules (Current Structure)
- auth: server/src/routes/auth.js
- instructor:
  - server/src/routes/instructor.courses.js
  - server/src/routes/instructor.enrollments.js
- faculty-advisor / fa:
  - server/src/routes/fa.courses.js
  - server/src/routes/fa.enrollments.js
- student:
  - server/src/routes/student.js
  - server/src/routes/student.courses.js
  - server/src/routes/student.enrollments.js
  - server/src/routes/studentAvailableCourses.js
  - server/src/routes/studentAcademicRecord.js
- system:
  - server/src/routes/system.js
  - server/src/routes/debugSystemSettings.js

#### 2.2.4 Endpoint Processing Pattern
Most protected endpoints follow this sequence:
1. Request arrives at route prefix.
2. authMiddleware verifies token and user identity.
3. requireRole verifies user role from profiles.
4. Route handler validates input.
5. Handler queries/updates Supabase tables.
6. API returns JSON success/error response.

### 2.3 Data Layer Low-Level Design (Supabase)

#### 2.3.1 Access Pattern
- Backend is the primary data access layer.
- Supabase JS client is created once and reused.
- Queries are expressed with table-oriented operations:
  - select
  - insert
  - update
  - filter by user/course/semester keys

#### 2.3.2 Core Logical Entities
- profiles: user role and identity linkage
- students: academic stats (cgpa, credits_acc, etc.)
- courses: course metadata and ownership
- enrollments: student-course mapping
- assignments and submissions
- attendance records
- system_settings: global settings (e.g., current semester)

#### 2.3.3 Security Model
- Authentication token issued by Supabase Auth
- Backend re-validates token for each protected request
- Role checks implemented at middleware layer
- Service role key used server-side only (never exposed to frontend)

### 2.4 Low-Level Sequence Diagram (Login + Protected API)
```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend (React)
    participant BE as Backend (Express)
    participant SA as Supabase Auth
    participant DB as Supabase PostgreSQL

    User->>FE: Submit login form (email/password)
    FE->>BE: POST /auth/login
    BE->>SA: signInWithPassword(email, password)
    SA-->>BE: session + access_token + user
    BE->>DB: SELECT role FROM profiles WHERE id=user.id
    DB-->>BE: role
    BE-->>FE: access_token + role
    FE->>FE: Store token/role in localStorage

    User->>FE: Open protected dashboard feature
    FE->>BE: GET /student/profile (Authorization: Bearer token)
    BE->>SA: getUser(token)
    SA-->>BE: valid user
    BE->>DB: SELECT role FROM profiles WHERE id=req.user.id
    DB-->>BE: student
    BE->>DB: SELECT cgpa, credits_acc FROM students
    DB-->>BE: profile data
    BE-->>FE: JSON response
```

## 3. Architecture Mapping to Existing Codebase

### 3.1 Frontend Mapping
- frontend/src/main.jsx: React app bootstrap
- frontend/src/App.jsx: role-based app shell and screen switching
- frontend/src/auth.js: local token/role management
- frontend/src/api.js: authenticated API utility wrapper
- frontend/src/dashboards/*: role-specific presentation modules

### 3.2 Backend Mapping
- server/src/index.js: app initialization and route registration
- server/src/middleware/auth.js: JWT authentication guard
- server/src/middleware/roles.js: RBAC authorization guard
- server/src/routes/auth.js: signup/login APIs
- server/src/routes/*: domain and role-specific business endpoints
- server/src/supabaseClient.js: shared Supabase client construction

## 4. Quality Considerations in Architecture

### 4.1 Performance
- Keep route handlers lean and query-focused.
- Paginate list-heavy endpoints (courses/enrollments/submissions).
- Add indexes on frequent filter keys (user_id, course_id, semester).

### 4.2 Security
- Enforce auth + role checks on all protected endpoints.
- Keep service role key only in backend environment variables.
- Validate request payloads to reduce malformed input and abuse.

### 4.3 Scalability
- Preserve role-based route modularity as features expand.
- Split large route files into controller/service layers when needed.
- Introduce caching for read-heavy dashboard summaries.

## 5. Future Low-Level Enhancements
- Add centralized request validation (schema-based validation).
- Add structured logging and correlation IDs for traceability.
- Introduce service and repository layers for cleaner testability.
- Add background workers for notifications and report generation.
