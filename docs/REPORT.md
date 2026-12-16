# Shop Ledger System (Udhaar Khata) — Project Report

---

## 1. Title Page

- **Project Title:** Shop Ledger System (Udhaar Khata)
- **Student Name:** Ahmad Ali
- **SAP ID:** 70153508
- **Tech Stack:** FastAPI (Python), MySQL 8 (XAMPP), React 19 (Vite), Swagger UI

---

## 2. Problem Statement

Small neighborhood (*mohalla*) shops in Pakistan still record customer credit (*udhaar*) and partial repayments in paper registers. Over time, this manual process causes serious operational problems:

1. **Calculation errors and lost records:** Paper registers get torn, smudged, or lost, and manual addition/subtraction leads to mistakes.
2. **Disputes with customers:** Without clear entry dates, descriptions, and running balances, customers often dispute how much they owe.
3. **No overdue tracking:** Shopkeepers forget which customers have not paid for over a month, tying up working capital.
4. **Slow follow-up:** Manually checking each page and typing reminder messages takes time, so overdue payments are rarely followed up consistently.

---

## 3. Proposed Solution and Objectives

The **Shop Ledger System (Udhaar Khata)** is a web application that digitizes credit management for a shopkeeper. Its main objectives are:

- **Secure Multi-User Access:** Each shopkeeper registers and logs in with JWT authentication and sees only their own customers.
- **Full CRUD Operations:** Create, read, update, and delete both **Customers** and **Ledger Entries** (`udhaar` and `payment`).
- **Automatic Balance & Running Balance:** Customer balances are always calculated from entries—never stored—eliminating stale totals.
- **Overdue Detection & WhatsApp Reminders:** Automatically flags customers overdue by more than 30 days and generates a ready Roman Urdu message with a one-click `https://wa.me/92...` link.
- **Analytics & Printable Reports:** Provides a live dashboard, 6-month udhaar vs. payment bar chart, top defaulters list, and print-friendly report view.
- **Optional AI Risk Prediction:** Uses a lightweight Logistic Regression model to classify customer payment risk (`low`, `medium`, `high`).

---

## 4. Technologies Used and Why

| Layer | Technology | Reason for Choice |
| --- | --- | --- |
| Backend Framework | **FastAPI (Python 3.12)** | Fast, clean syntax, automatic request validation with Pydantic v2, and built-in Swagger UI. |
| ASGI Server | **Uvicorn** | Lightweight, high-performance server for running FastAPI locally on port `8000`. |
| ORM & Driver | **SQLAlchemy 2.x + PyMySQL** | Clean Python models for MySQL tables with foreign key relationships and cascade deletes. |
| Authentication | **python-jose (JWT) + passlib (bcrypt 4.0.1)** | Industry-standard stateless Bearer token auth and salted password hashing. |
| Database | **MySQL 8 (XAMPP)** | Reliable relational database with `DECIMAL(10,2)` precision, `ENUM`, `CHECK`, and `ON DELETE CASCADE`. |
| Frontend | **React 19 + Vite + React Router + Axios** | Fast component-based UI with plain CSS design tokens and automatic JWT token attachment. |
| AI Module | **scikit-learn (Logistic Regression)** | Simple, explainable binary classifier trained on 5 khata features. |

---

## 5. Database Design

The database `shop_ledger` consists of **4 normalized tables** (`database/schema.sql`):

1. **`users`**: Stores shopkeeper accounts (`id`, `name`, `email` UNIQUE, `password_hash`, `shop_name`, `phone`, `created_at`).
   - *Screenshot:* `docs/screenshots/01-db-users-table.png`
2. **`customers`**: Stores customers linked to a shopkeeper via `user_id` (`id`, `user_id`, `name`, `phone`, `address`, `created_at`).
   - *Screenshot:* `docs/screenshots/02-db-customers-table.png`
3. **`ledger_entries`**: Stores `udhaar` and `payment` transactions (`id`, `customer_id`, `type ENUM('udhaar','payment')`, `amount DECIMAL(10,2) CHECK (amount > 0)`, `description`, `entry_date`, `created_at`).
   - *Screenshot:* `docs/screenshots/03-db-ledger-entries-table.png`
4. **`reminders`**: Logs sent WhatsApp reminders (`id`, `customer_id`, `message`, `status ENUM('pending','sent')`, `created_at`, `sent_at`).
   - *Screenshot:* `docs/screenshots/04-db-reminders-table.png`

### Relationships & ERD
- One `User` has many `Customers` (`ON DELETE CASCADE`).
- One `Customer` has many `LedgerEntries` and many `Reminders` (`ON DELETE CASCADE`).
- *ERD Screenshot:* `docs/screenshots/05-erd.png`

### Core Business Rules
- **Balance Formula:** `balance = SUM(udhaar) - SUM(payment)` (computed dynamically, never stored).
- **Overdue Rule:** A customer is `overdue` if `balance > 0` AND (`last_payment_date` is more than 30 days ago OR the customer never paid and their first `udhaar` is more than 30 days old).
- **Status Rule:** `balance == 0` → `clear`; overdue → `overdue`; otherwise → `active`.

---

## 6. System Architecture

The application follows a **3-tier client-server architecture**:

```text
[ React 18 SPA (Port 5173) ]
        │  Axios + Bearer JWT (HTTP/JSON)
        ▼
[ FastAPI Backend (Port 8000) ]
  ├── Routers: auth, customers, entries, dashboard, reports, reminders, predict
  ├── Security: bcrypt hashing + HS256 JWT verification (get_current_user)
  └── Shared Helpers: balance, overdue status, WhatsApp wa.me formatter
        │  SQLAlchemy 2.x + PyMySQL
        ▼
[ MySQL 8 Database (Port 3306) - shop_ledger ]
```

---

## 7. Implemented Functionality

### Authentication & Ownership
- Shopkeeper registration (`/register`), login (`/login`) with JWT stored in `localStorage`, protected routes, and logout.
- Every query filters by `customers.user_id == current_user.id`; accessing another user's customer returns `404`.
- *Screenshot:* `docs/screenshots/06-login.png`

### CRUD Operations (Customers & Ledger Entries)
- **Customers:** List, search by name/phone, filter by status (`all`, `active`, `overdue`, `clear`), add, edit, and delete with confirmation dialog (`CustomerModal`, `ConfirmDialog`).
  - *Screenshots:* `08-customers-list.png`, `09-add-customer.png`, `10-edit-customer.png`, `11-delete-customer.png`
- **Ledger Entries (Khata):** View chronological history with running balance per row, add `udhaar` or `payment`, edit, and delete (`EntryModal`).
  - *Screenshots:* `12-khata.png`, `13-add-entry.png`, `14-edit-entry.png`

### Five Additional Services
1. **Automatic Balance & Running Balance Service:** Live calculation from `ledger_entries`.
2. **Dashboard Analytics Service:** Total outstanding (`Rs 59,500` on seed data), today's udhaar/payment, overdue count (`4`), recent 5 entries, and quick overdue list.
   - *Screenshot:* `docs/screenshots/07-dashboard.png`
3. **WhatsApp Reminder Service:** 30-day overdue detection, Roman Urdu message preview, international phone conversion (`0301-1234567` → `923011234567`), `wa.me` launch, and persistent `Reminder Sent` logging.
   - *Screenshot:* `docs/screenshots/15-reminders.png`
4. **Report Generation Service:** 6-month pure CSS bar chart, top 5 defaulters (with address), all-time summary, daily closing (`Aaj ka Hisaab` via `GET /reports/daily`), CSV export (`customers.csv`, `monthly-report.csv`), and print-friendly CSS (`window.print()`) on both Reports and Customer Khata.
   - *Screenshot:* `docs/screenshots/16-reports.png`
5. **Search & Filtering Service:** Backend query parameters `search` and `status` on `GET /customers`.

### Optional AI Risk Prediction Service
- `POST /predict/risk` trains a `StandardScaler + LogisticRegression` pipeline on 240 synthetic rows using 5 customer features (`balance`, `days_since_payment`, `num_entries`, `avg_payment_gap`, `payment_ratio`) and returns `risk_score`, `risk_label`, and `reason`.

---

## 8. API Documentation Summary

All endpoints are documented interactively in Swagger UI at `http://localhost:8000/docs` (*Screenshot:* `17-swagger-endpoints.png`).

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | No | Health check |
| `POST` | `/auth/register` | No | Register shopkeeper (`201`) |
| `POST` | `/auth/login` | No | Login and return JWT (`200`) |
| `GET` | `/auth/me` | Yes | Current shopkeeper profile |
| `POST` | `/customers` | Yes | Create customer (`201`) |
| `GET` | `/customers` | Yes | List/search/filter customers |
| `GET` | `/customers/{id}` | Yes | Customer detail + totals |
| `PUT` | `/customers/{id}` | Yes | Update customer |
| `DELETE` | `/customers/{id}` | Yes | Delete customer (cascade) |
| `POST` | `/customers/{id}/entries` | Yes | Add udhaar/payment (`201`) |
| `GET` | `/customers/{id}/entries` | Yes | Entries with running balance |
| `PUT` | `/entries/{id}` | Yes | Update entry |
| `DELETE` | `/entries/{id}` | Yes | Delete entry |
| `GET` | `/dashboard/stats` | Yes | Dashboard stats + recent 5 (`18-swagger-dashboard-stats.png`) |
| `GET` | `/reports/monthly` | Yes | Last 6 months udhaar vs payment |
| `GET` | `/reports/top-defaulters` | Yes | Top 5 customers by balance |
| `GET` | `/reports/summary` | Yes | All-time totals and counts |
| `GET` | `/reports/daily` | Yes | Daily closing (`Aaj ka Hisaab`) summary |
| `GET` | `/reminders/overdue` | Yes | Overdue list + `wa.me` links (`19-swagger-reminders-overdue.png`) |
| `POST` | `/reminders/{id}/send` | Yes | Mark reminder sent (`201`) |
| `GET` | `/reminders` | Yes | Reminder history |
| `POST` | `/predict/risk` | Yes | AI payment risk prediction |

---

## 9. Testing Summary

- **Automated Test Suite (`pytest`):**
  - `14 passed in 5.63s` across `backend/tests/test_helpers.py`, `backend/tests/test_schemas.py`, `backend/tests/test_predict.py`, and `backend/tests/test_api_smoke.py`.
  - Covers balance/status/30-day overdue boundary (`30` vs `31` days), `wa.me/92...` phone conversion, Pakistani mobile normalization (`03011234567` → `0301-1234567`), `Decimal` & future-date validation, `503` AI fallback, and `401` auth guards.
- **Live End-to-End API & Database Verification (MySQL via XAMPP 8.2, `localhost:3306`):**
  - `database/schema.sql` and `database/seed.sql` executed twice in a row with zero errors; `SHOW TABLES` confirmed all 4 tables (`users`, `customers`, `ledger_entries`, `reminders`).
  - `GET /dashboard/stats`: `total_outstanding = 59500.0`, `today_udhaar = 500.0`, `today_payment = 3200.0`, `overdue_count = 4`, `customer_count = 8`.
  - `GET /customers` & `GET /customers/{id}/entries`: `8` customers; Muhammad Ramzan has `6` entries with final `running_balance = 12500.0`.
  - `GET /reminders/overdue` & `POST /reminders/{id}/send`: `4` overdue customers with `https://wa.me/92...` links; clear customer returns `400`; active customer returns `201`.
  - `GET /reports/monthly`, `GET /reports/top-defaulters`, `GET /reports/daily`: `6` monthly buckets; #1 defaulter `Allah Ditta` (`Near Jamia Masjid`, `Rs 18,750`); daily closing `net = 2700.0`, `entries_count = 3`, `top_payment_customer = Ghulam Mustafa`.
  - `POST /predict/risk`: Allah Ditta → `high (1.0)`, Imran Ahmed → `low (0.05)`.
  - `GET /docs` (Swagger UI): `HTTP 200`.
- **Frontend Production Build:** `npm run build` passed (`95 modules transformed`, `0` errors).
- **Screenshots (`docs/screenshots/`):** Checklist is in `docs/screenshots/README.md`; `01`–`05` (MySQL Workbench) and `06`–`19` (Browser/Swagger) PNGs are to be captured manually before final submission.

---

## 10. Conclusion and Future Work

The **Shop Ledger System (Udhaar Khata)** solves the core record-keeping, balance-tracking, and overdue follow-up problems of small *mohalla* shops using a clean, modern web stack.

**Future Work:**
- Native Android/iOS mobile app for on-the-go entry recording.
- Automated SMS / WhatsApp Business API reminders.
- Multi-branch support and staff role permissions.
- PDF receipt export per customer.
