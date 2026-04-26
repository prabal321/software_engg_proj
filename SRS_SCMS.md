# Smart Campus Management System (SCMS)
## Software Requirements Specification (SRS)

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional and non-functional requirements for the Smart Campus Management System (SCMS). The system is designed to automate and streamline academic and administrative workflows in a university environment.

### 1.2 Scope
SCMS is a role-based web platform for managing:
- Student information and academic records
- Course enrollment and course-related operations
- Attendance tracking
- Assignment lifecycle (creation, submission, grading)
- Notifications and announcements
- Administrative reporting and monitoring

Primary stakeholders are students, faculty/instructors, and administrators.

### 1.3 Definitions, Acronyms, and Abbreviations
- **SCMS:** Smart Campus Management System
- **Admin:** System administrator responsible for user and system management
- **Faculty/Instructor:** Teaching staff managing courses, attendance, and grading
- **Student:** End user enrolled in courses
- **RBAC:** Role-Based Access Control
- **Supabase:** Backend platform used in this project for database, authentication, and related services

### 1.4 Intended Audience
This document is intended for:
- Project stakeholders and academic management
- Developers and QA engineers
- System administrators and deployment engineers

## 2. Overall Description

### 2.1 Product Perspective
SCMS is a full-stack web application with:
- **Frontend:** React
- **Backend/API:** Node.js with Express
- **Database:** **Supabase (PostgreSQL)**

The platform centralizes academic and administrative operations using role-specific dashboards and secure APIs.

### 2.2 Product Functions
High-level product functions include:
- Secure user authentication and authorization
- Role-based dashboards and access control
- Course creation, viewing, and enrollment management
- Attendance marking and tracking
- Assignment publishing, submission, and evaluation
- Notifications for deadlines and announcements
- Administrative monitoring and report generation

### 2.3 User Classes and Characteristics
| User Type | Description | Key Privileges |
|---|---|---|
| Admin | Manages system and users | User management, report access, system monitoring |
| Faculty/Instructor | Handles teaching activities | Course management, attendance, assignments, grading |
| Student | Accesses learning services | View courses, submit work, view attendance and notifications |

### 2.4 Operating Environment
- **Client:** Modern web browsers (Chrome, Edge, Firefox, Safari)
- **Frontend Hosting:** Static hosting/CDN-ready environment
- **Backend Runtime:** Node.js (LTS)
- **Database & Auth:** Supabase (PostgreSQL + auth services)
- **Network:** Reliable internet connection for real-time access

### 2.5 Constraints
- Limited budget; preference for open-source tools
- Must support at least 500 registered users
- Must run reliably in browser-based environments
- Must conform to institutional privacy and data handling policies

### 2.6 Assumptions and Dependencies
- University users have valid credentials and assigned roles
- Stable internet is available during usage
- Supabase services are available and properly configured
- Role definitions and academic calendars are maintained by administrators

## 3. Functional Requirements

### 3.1 Authentication and Authorization
**FR-1**: The system shall allow users to log in securely using authenticated credentials.  
**FR-2**: The system shall enforce RBAC for Admin, Faculty/Instructor, and Student roles.  
**FR-3**: The system shall prevent unauthorized access to role-restricted routes and APIs.  
**FR-4**: The system shall support user session management and secure logout.

### 3.2 Student Module
**FR-5**: Students shall be able to view their enrolled/current semester courses.  
**FR-6**: Students shall be able to view attendance records and percentages per course.  
**FR-7**: Students shall be able to submit assignments before deadlines.  
**FR-8**: Students shall receive notifications for deadlines, announcements, and updates.  
**FR-9**: Students shall be able to view their academic record/history.

### 3.3 Faculty/Instructor Module
**FR-10**: Faculty shall be able to create/manage course content and offerings.  
**FR-11**: Faculty shall be able to upload assignments with deadlines and instructions.  
**FR-12**: Faculty shall be able to mark attendance for scheduled sessions.  
**FR-13**: Faculty shall be able to evaluate and grade submitted assignments.  
**FR-14**: Faculty shall be able to view student performance data for their courses.

### 3.4 Admin Module
**FR-15**: Admin shall be able to create, update, and deactivate user accounts.  
**FR-16**: Admin shall be able to manage user roles and permissions.  
**FR-17**: Admin shall be able to monitor system usage and key operational metrics.  
**FR-18**: Admin shall be able to generate academic and operational reports.

### 3.5 Assignment Management
**FR-19**: The system shall support assignment creation with title, description, due date, and attachments.  
**FR-20**: The system shall store assignment submissions with timestamps.  
**FR-21**: The system shall flag submissions as on-time or late based on configured deadline rules.  
**FR-22**: The system shall allow faculty to provide marks and feedback.

### 3.6 Attendance Management
**FR-23**: The system shall allow attendance marking per class session.  
**FR-24**: The system shall maintain historical attendance records per student and course.  
**FR-25**: The system shall compute attendance percentages automatically.

### 3.7 Notification System
**FR-26**: The system shall generate notifications for assignment deadlines.  
**FR-27**: The system shall allow Admin/Faculty to post announcements.  
**FR-28**: The system shall display role-relevant notifications in user dashboards.

### 3.8 Reporting
**FR-29**: The system shall provide course-level and user-level performance reports.  
**FR-30**: The system shall provide attendance and submission analytics for authorized roles.

## 4. Non-Functional Requirements

### 4.1 Performance
- Average API response time should be less than 2 seconds under normal load.
- The system should support at least 100 concurrent active users.
- Key dashboard pages should load within acceptable user-perceived latency.

### 4.2 Security
- Authentication and authorization shall be enforced for all protected resources.
- Sensitive data shall be encrypted in transit (HTTPS/TLS).
- Passwords and authentication flows shall follow Supabase security best practices.
- Input validation and access checks shall be applied at API boundaries.

### 4.3 Usability
- The UI shall be responsive across desktop and mobile form factors.
- Navigation shall be role-specific and intuitive.
- Forms and workflow steps shall provide clear validation and error feedback.

### 4.4 Reliability and Availability
- The system should maintain high uptime during academic operations.
- Data persistence must be reliable with backup/recovery strategy via Supabase capabilities.
- Failures should return actionable error messages without exposing sensitive internals.

### 4.5 Scalability
- Architecture shall support growth in users, courses, and historical records.
- Database schema and API design should support future module expansion.

### 4.6 Maintainability
- Codebase should remain modular with clear separation of concerns.
- API routes, middleware, and UI modules should be organized by domain/role.
- Logging and monitoring should support troubleshooting and audits.

## 5. External Interface Requirements

### 5.1 User Interface
- Role-based dashboards:
  - Student Dashboard
  - Faculty/Instructor Dashboard
  - Admin Dashboard
- Core screens:
  - Login/Signup
  - Course listing and details
  - Attendance view/marking pages
  - Assignment upload/submission/grading pages
  - Notifications and reports

### 5.2 Software Interfaces
- REST APIs served by Node.js/Express backend
- Supabase client integration for database and authentication

### 5.3 Database Interface
SCMS data is stored in **Supabase (PostgreSQL)** and includes core entities such as:
- Users and roles
- Courses and enrollments
- Assignments and submissions
- Attendance records
- Notifications
- Academic records and report metadata

## 6. System Architecture

### 6.1 Architecture Overview
- **Frontend Layer:** React application for role-based UI and user interactions
- **Backend Layer:** Node.js/Express APIs handling business logic and RBAC
- **Data Layer:** Supabase PostgreSQL tables, relationships, and secure access rules

### 6.2 High-Level Flow
1. User authenticates through secure auth flow.
2. Backend validates role and permissions.
3. Frontend loads role-specific dashboard data via protected APIs.
4. Data is persisted/retrieved from Supabase.
5. Notifications and reports are generated based on events and queries.

## 7. Future Enhancements (Optional)
- Real-time notifications and activity feeds
- AI-based risk alerts for low attendance/performance
- Parent/guardian portal support
- Timetable and exam scheduling modules
- LMS integrations and analytics exports

## 8. Acceptance Criteria Summary
- Role-based authentication works for all user classes.
- Student, faculty, and admin core workflows are functional end-to-end.
- Attendance and assignment modules function with deadline and grading support.
- Notifications and reports are available to authorized users.
- Database integration is fully implemented on **Supabase**.
- Performance, security, and usability requirements meet baseline targets.
