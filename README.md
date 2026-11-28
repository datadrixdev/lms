# Datadrix LMS — Learning Management System

A modern, production-ready, secure Learning Management System (LMS) built with **Python Flask** for **Datadrix Institute**.

The platform is designed with a premium, minimal, light-themed aesthetic, providing an intuitive experience for students enrolled in Datadrix technical programs.

---

## 1. Key Features & Architecture

- **Strict Student Eligibility**: Only students officially enrolled in the Datadrix registration database can authenticate. No public student registration option is exposed.
- **Initial Password & Provisioning**: Newly enrolled students are automatically provisioned with a secure hash of the temporary password `Datadrix@123`. Passwords are never stored in plain text.
- **Forced First-Time Password Change**: On their first sign-in, students are intercepted by server-side middleware and restricted to a dedicated `/set-password` page until a 12+ character compliant password is established. Direct access to `/dashboard`, `/my-course`, etc., is strictly blocked.
- **2-Factor Identity Password Recovery**: Forgot password requires verifying both the student's **registered email** and **registered mobile number** against Datadrix records, preventing unauthorized account takeovers.
- **Cryptographic Expiring Reset Tokens**: Single-use tokens expire after 30 minutes. Only SHA-256 hashes of tokens are stored in the database. Tokens cannot be reused or replayed.
- **Enterprise Security Controls**:
  - Werkzeug password hashing.
  - CSRF protection across all forms (`Flask-WTF`).
  - Strict session management and HTTPOnly cookies.
  - Defense against brute-force attacks via sliding-window in-memory rate limiting and account lockout.
  - Generic responses on failed login/recovery to prevent account enumeration.
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `HSTS`).
- **Real Student Data & Dashboard**:
  - Live welcome banner with student name, registered course, student ID, start date, and duration.
  - 6 modular academic cards: *My Course*, *Course Duration*, *Learning Progress*, *Upcoming Classes*, *Assignments*, *Announcements*.
  - View-only profile preventing students from tampering with registered contact or course allocations.
- **Datadrix Staff Administration Desk**:
  - Dedicated `/admin/register-student` and `/admin/students` endpoints allowing staff to enroll students, sync unprovisioned accounts, or disable access.

---

## 2. Technology Stack

- **Backend:** Python 3.10+ / Flask 3.1
- **ORM & DB:** Flask-SQLAlchemy 3.1, PyMySQL 1.2, MySQL 8.0 / SQLite (fallback)
- **Authentication:** Flask-Login 0.6 with secure session management
- **Forms & Validation:** Flask-WTF 1.3, WTForms 3.3, email-validator
- **Security:** Werkzeug password hashing, SHA-256 token hashing
- **Email Service:** SMTP over TLS with configurable environment variables and local fallback
- **Frontend:** HTML5, CSS3, JavaScript, Bootstrap 5.3, Bootstrap Icons
- **Production Server:** Gunicorn / Waitress

---

## 3. Database Schema

The database design maintains the Datadrix student registration records as the single source of truth and links auxiliary LMS security tables via foreign keys.

### `students` (Datadrix Registration Database)
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | PK, Auto Increment | Primary key |
| `student_id` | String(50) | Unique, Not Null, Index | Unique student code (e.g. `DTX-2026-001`) |
| `username` | String(120) | Not Null | Student's full registered name |
| `email` | String(120) | Unique, Not Null, Index | Registered email address |
| `phone` | String(30) | Not Null, Index | Registered mobile number |
| `course` | String(150) | Not Null | Enrolled program |
| `start_date` | Date | Not Null | Batch commencement date |
| `duration` | String(50) | Not Null | Course duration (e.g. `6 Months`) |
| `is_active` | Boolean | Not Null, Default True | Enrollment active status |
| `created_at` | DateTime | Not Null | Registration timestamp |
| `updated_at` | DateTime | Not Null | Last update timestamp |

### `lms_accounts` (LMS Authentication Model)
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | PK, Auto Increment | Primary key |
| `student_id` | Integer | FK (`students.id`), Unique, Index | 1-to-1 link to student registration record |
| `email` | String(120) | Unique, Not Null, Index | Matches student email |
| `password_hash` | String(255) | Not Null | Werkzeug password hash |
| `must_change_password`| Boolean | Not Null, Default True | Forces password reset on 1st login |
| `is_active_account` | Boolean | Not Null, Default True | Account active status |
| `failed_login_attempts`| Integer| Not Null, Default 0 | Consecutive failed login counter |
| `locked_until` | DateTime | Nullable | Lockout timestamp if threshold exceeded |
| `created_at` | DateTime | Not Null | Account creation timestamp |
| `last_login_at` | DateTime | Nullable | Most recent sign-in timestamp |

### `password_reset_tokens` (Recovery Tokens)
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | PK, Auto Increment | Primary key |
| `student_id` | Integer | FK (`students.id`), Index | Targeted student account |
| `token_hash` | String(128) | Unique, Not Null, Index | SHA-256 hash of single-use token |
| `expires_at` | DateTime | Not Null | Expiration timestamp (30 mins) |
| `used_at` | DateTime | Nullable | Consumption timestamp (prevents replay) |
| `created_at` | DateTime | Not Null | Issuance timestamp |

---

## 4. Setup Instructions for Windows

### Prerequisites
- Python 3.10 or higher
- PowerShell or Command Prompt

### Step 1: Navigate to Project Directory
```powershell
cd c:\Users\Dell\Desktop\lms
```

### Step 2: Create and Activate Virtual Environment (Optional but recommended)
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Step 3: Install Dependencies
```powershell
python -m pip install -r requirements.txt
```

### Step 4: Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Ensure your database and SMTP settings are set in `.env`.

### Step 5: Initialize Database & Seed Initial Students
```powershell
python seed_students.py
```
This initializes the database tables and registers 4 initial Datadrix students:
- `rahul.sharma@datadrix.com` (DTX-2026-001) — Data Science & Machine Learning
- `priya.patel@datadrix.com` (DTX-2026-002) — Full Stack Web Development
- `deepak.chahar@datadrix.com` (DTX-2026-003) — Artificial Intelligence & GenAI
- `ananya.verma@datadrix.com` (DTX-2026-004) — Cloud Computing & DevOps

All initial accounts are provisioned with:
- Initial Password: `Datadrix@123`
- `must_change_password`: `True`

### Step 6: Start Application
```powershell
python run.py
```
Open your browser at: **`http://127.0.0.1:5000`**

---

## 5. Configuration & SMTP Setup

Edit `.env` to configure your settings:

```env
FLASK_ENV=development
SECRET_KEY=replace-with-a-secure-random-secret
PORT=5000

# Database Configuration:
# For MySQL:
# DATABASE_URL=mysql+pymysql://root:password@localhost:3306/datadrix_lms
# For SQLite:
DATABASE_URL=sqlite:///datadrix_lms.db

# SMTP Configuration:
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USE_TLS=True
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-16-character-app-password
MAIL_DEFAULT_SENDER="Datadrix LMS <no-reply@datadrix.com>"

# Trusted Base URL:
APP_BASE_URL=http://127.0.0.1:5000

# Security Policies:
PASSWORD_RESET_TIMEOUT_MINUTES=30
MAX_FAILED_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION_MINUTES=15
```

### Gmail App Password Note
For Gmail SMTP, enable 2-Step Verification on your Google Account, navigate to **Security → App Passwords**, generate a password for "Mail", and paste the 16-character string into `SMTP_PASSWORD`.

If SMTP credentials are not configured or the network is offline, the LMS automatically saves generated password reset emails to `instance/sent_emails/` for inspection without interrupting the user experience.

---

## 6. Running Automated Tests

Run the complete test suite:
```powershell
python -m pytest -v
```

The test suite validates all 18 requirements:
1. `test_registered_student_initial_login`: Verifies registered student authenticates with initial password.
2. `test_unregistered_email_login_fails`: Verifies unregistered email is rejected.
3. `test_incorrect_password_fails`: Verifies incorrect credentials return generic failure.
4. `test_first_login_redirects_to_password_setup`: Verifies first login redirects to `/set-password`.
5. `test_first_time_password_change_succeeds`: Verifies password change removes forced-change flag and updates hash.
6. `test_protected_routes_blocked_before_password_change`: Verifies direct URL requests to `/dashboard`, `/my-course`, or `/profile` are blocked and redirected to `/set-password`.
7. `test_normal_login_after_password_change`: Verifies normal sign-in goes directly to `/dashboard`.
8. `test_forgot_password_matching_details`: Verifies recovery token is generated when email and phone match.
9. `test_forgot_password_mismatched_phone`: Verifies mismatched recovery info returns a generic response.
10. `test_email_generation_and_local_fallback`: Verifies email service constructs the message and falls back to local storage if needed.
11. `test_valid_reset_token_flow`: Verifies end-to-end password reset using single-use token.
12. `test_expired_reset_token_rejected`: Verifies tokens past 30 minutes are rejected.
13. `test_consumed_reset_token_reuse_rejected`: Verifies replay attacks are prevented.
14. `test_weak_password_rejected`: Verifies 12+ character complexity, uppercase, lowercase, numbers, symbols, and rejection of default password.
15. `test_student_account_disabled_access_revoked`: Verifies disabled student access is revoked.
16. `test_isolation_between_student_accounts`: Verifies student isolation and confidentiality.
17. `test_rate_limiter_blocks_excessive_attempts`: Verifies brute-force protection.
18. `test_registration_data_remains_intact_and_preserves_password`: Verifies updating registration records never resets passwords.

---

## 7. Production Deployment (Gunicorn / Waitress / Reverse Proxy)

### Using Waitress (Windows Production Server)
```powershell
python -m pip install waitress
waitress-serve --listen=127.0.0.1:5000 "run:app"
```

### Using Gunicorn (Linux Production Server)
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 "run:app" --access-logfile - --error-logfile -
```

### Nginx Reverse Proxy Configuration Snippet
```nginx
server {
    listen 80;
    server_name lms.datadrix.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name lms.datadrix.com;

    ssl_certificate /etc/letsencrypt/live/lms.datadrix.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/lms.datadrix.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /static/ {
        alias /var/www/datadrix_lms/app/static/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

---

## 8. Datadrix Staff Administration Endpoints

- **`/admin/register-student`**: Enrolls a new student with `student_id`, `username`, `email`, `phone`, `course`, `start_date`, and `duration`, and immediately provisions their LMS credentials with `Datadrix@123` hashed.
- **`/admin/students`**: Directory of all enrolled students, showing course details, active status, LMS account status, and controls to toggle active/disabled states.
- **`flask seed-students`**: CLI command to seed the standard cohort.
- **`flask provision-accounts`**: CLI command to safely sync any unprovisioned registration records.
