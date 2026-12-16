# Shop Ledger System (Udhaar Khata) - Complete Development Plan

> Instructions for the implementing agent (Antigravity): Implement this project exactly as specified below, phase by phase, in order. Use the exact table names, endpoint paths, field names, and design tokens given here. After each phase, run the project and verify the phase acceptance criteria before moving to the next phase. Do not add extra features that are not listed. Do not use any paid API.

## 1. Project Overview

**Project name:** Shop Ledger System (Udhaar Khata)

**Problem:** Small mohalla shops in Pakistan still record customer credit (udhaar) in paper registers. Balances get lost, shopkeepers forget who owes how much, customers dispute entries, and nobody follows up on overdue payments.

**Solution:** A web application where a shopkeeper registers, adds customers, records udhaar and payment entries in each customer's digital khata, sees automatically calculated balances, gets overdue customer alerts with one-click WhatsApp reminders, and views monthly reports.

**Assignment context:** This is a university assignment (20 marks). It must demonstrate:
- Full CRUD operations (Create, Read, Update, Delete) - 5 marks
- At least one meaningful additional service - 5 marks (this project implements five services)
- Database design and connectivity - 2.5 marks
- Problem identification and project design - 2.5 marks
- API development and testing (Swagger UI) - 2.5 marks
- Documentation and live demonstration - 2.5 marks
- Optional AI integration through an API for distinction

The student must be able to explain every file in a viva, so keep the code clean, simple, and well commented. Avoid clever abstractions.

## 2. Tech Stack (exact)

Backend:
- Python 3.11+
- FastAPI (latest stable)
- Uvicorn (ASGI server), port 8000
- SQLAlchemy 2.x (ORM)
- PyMySQL (MySQL driver)
- Pydantic v2 (request/response schemas)
- python-jose[cryptography] (JWT)
- passlib[bcrypt] with bcrypt pinned to 4.0.1 in requirements.txt (newer bcrypt releases break passlib at runtime; do not install unpinned bcrypt)
- python-dotenv (environment variables)
- scikit-learn (ONLY for the optional Phase 10 AI endpoint)

Database:
- MySQL 8 (via XAMPP for local demo)
- Database name: `shop_ledger`

Frontend:
- React 18 with Vite, port 5173
- React Router DOM (routing)
- Axios (API calls)
- Plain CSS with the design tokens in Section 8 (no Tailwind, no UI library)

API testing:
- Swagger UI (built into FastAPI at http://localhost:8000/docs)
- Postman (backup collection)

## 3. Project Structure

```
shop-ledger/
  backend/
    main.py                  # FastAPI app, CORS, router registration
    database.py              # SQLAlchemy engine, session, Base
    models.py                # SQLAlchemy models: User, Customer, LedgerEntry, Reminder
    schemas.py               # Pydantic request/response schemas
    security.py              # Password hashing, JWT create/verify, get_current_user
    routers/
      auth.py                # /auth endpoints
      customers.py           # /customers endpoints
      entries.py             # ledger entry endpoints
      dashboard.py           # /dashboard/stats
      reports.py             # /reports endpoints
      reminders.py           # /reminders endpoints
      predict.py             # optional AI endpoint (Phase 10)
    requirements.txt
    .env                     # DATABASE_URL, JWT_SECRET (never commit real secret)
    .env.example
  frontend/
    index.html
    package.json
    vite.config.js
    src/
      main.jsx
      App.jsx                # Routes + auth guard
      api.js                 # Axios instance, token interceptor
      index.css              # Design tokens + all component styles
      components/
        Sidebar.jsx
        StatCard.jsx
        CustomerTable.jsx
        EntryModal.jsx       # Add Udhaar / Add Payment
        CustomerModal.jsx    # Add / Edit customer
        ConfirmDialog.jsx
      pages/
        Login.jsx
        Register.jsx
        Dashboard.jsx
        Customers.jsx
        CustomerKhata.jsx
        Reminders.jsx
        Reports.jsx
  database/
    schema.sql               # CREATE DATABASE + tables
    seed.sql                 # Demo data (relative dates, see Section 5)
  docs/
    screenshots/             # Assignment screenshots go here
  README.md                  # Setup and run instructions
```

## 4. Database Design

Four tables. All money values are DECIMAL(10,2). All timestamps default to CURRENT_TIMESTAMP.

```sql
CREATE DATABASE IF NOT EXISTS shop_ledger;
USE shop_ledger;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  shop_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_customers_user (user_id)
);

CREATE TABLE ledger_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  type ENUM('udhaar','payment') NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  description VARCHAR(255),
  entry_date DATE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_entries_customer (customer_id),
  INDEX idx_entries_date (entry_date)
);

CREATE TABLE reminders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  message VARCHAR(500) NOT NULL,
  status ENUM('pending','sent') DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_reminders_customer (customer_id)
);
```

Relationships:
- One user (shopkeeper) has many customers.
- One customer has many ledger entries and many reminders.
- Deleting a customer deletes his entries and reminders (CASCADE).

## 5. Business Rules (implement exactly)

1. **Balance formula:** customer balance = SUM(amount where type='udhaar') - SUM(amount where type='payment'). Balance is always calculated from entries, never stored as a column.
2. **Ownership:** a logged-in shopkeeper can only see and modify his own customers, entries, and reminders. Every query must filter by the current user's id (through customers.user_id). Accessing another user's customer returns 404.
3. **Overdue rule:** a customer is overdue if balance > 0 AND (last payment date is more than 30 days ago OR he has never paid and his first udhaar is more than 30 days old).
4. **Status rule:** balance = 0 -> "clear"; overdue -> "overdue"; otherwise -> "active".
5. **Validation:** amount must be > 0; customer name and phone are required; email must be valid and unique; password minimum 6 characters; entry_date cannot be in the future.
6. **Running balance:** in a customer's khata, entries are sorted by entry_date then id, and each row shows the running balance after that entry.
7. **WhatsApp reminder:** the system generates a ready message and a `https://wa.me/<phone>?text=<url-encoded message>` link. No WhatsApp API is used. IMPORTANT: wa.me only accepts international format with no dashes, spaces or leading zero, so convert the stored phone first (strip dashes/spaces, replace a leading 0 with 92; e.g. 0301-1234567 becomes 923011234567). A link built from the raw 0301-... number will not open. Marking a reminder as sent saves a row in the reminders table with status 'sent' and sent_at = now.
8. **Dashboard stats:** total outstanding (sum of all positive balances), today's udhaar total, today's payment total, overdue customer count, recent 5 entries across all customers.
9. **Monthly report:** for each of the last 6 months, total udhaar and total payment. Months with no entries show 0.
10. **Top defaulters:** top 5 customers by current balance, descending, balance > 0 only.
11. **Money in JSON:** amounts are DECIMAL in MySQL, so convert every balance/total to float in the API response schemas. Returning raw Decimal values causes serialization errors.
12. **days_overdue:** days since the last payment (or since the first udhaar if the customer never paid), minus 30. Example: Allah Ditta last paid 62 days ago, so days_overdue = 32.

## 6. Seed Data

Create the demo shopkeeper through the Register API (so the password is hashed correctly):
- Name: Ahmad Ali, Email: ahmad@shop.com, Password: 123456, Shop: Ahmad General Store, Phone: 0300-1234567

Seed 8 customers with entries so balances match these targets. Use dates relative to CURDATE() with DATE_SUB so the overdue demo works on any day. In seed.sql, look up the demo user's id by email (SELECT id INTO @uid FROM users WHERE email='ahmad@shop.com') and use @uid for every customer; never hardcode user_id = 1, because the id changes if the database is recreated:
- Muhammad Ramzan, 0301-1234567, Mohalla Islam Nagar, balance 12,500, overdue. Entries: udhaar 2,400 (75 days ago, "Atta 10kg + cheeni"), payment 1,000 (68 days ago), udhaar 3,150 (62 days ago, "Ghee 5kg + daal"), payment 2,000 (55 days ago), udhaar 11,450 (49 days ago, "Monthly rashan"), payment 1,500 (45 days ago).
- Shazia Bibi, 0322-1234567, Street 4 Block B, balance 3,200, active. Entries: udhaar 4,000 (6 days ago), payment 800 (4 days ago).
- Allah Ditta, 0345-1234567, Near Jamia Masjid, balance 18,750, overdue. Entries: udhaar 20,000 (76 days ago, "Monthly rashan"), payment 1,250 (62 days ago).
- Imran Ahmed, 0313-1234567, Main Bazaar Road, balance 0, clear. Entries: udhaar 1,200 (6 days ago), payment 1,200 (1 day ago).
- Naseem Akhtar, 0300-1234567, Street 9 Block C, balance 5,600, overdue. Entries: udhaar 7,000 (57 days ago), payment 1,400 (35 days ago).
- Ghulam Mustafa, 0333-1234567, Railway Colony, balance 8,200, active. Entries: udhaar 10,200 (11 days ago), payment 2,000 (1 day ago).
- Rukhsana Parveen, 0321-1234567, Street 2 Block A, balance 1,450, active. Entries: udhaar 1,900 (4 days ago), payment 450 (2 days ago).
- Tariq Mehmood, 0346-1234567, Mohalla Farooqabad, balance 9,800, overdue. Entries: udhaar 12,000 (67 days ago), payment 2,200 (51 days ago).

Total outstanding must equal Rs 59,500 and overdue count must equal 4.

## 7. API Specification

Base URL: http://localhost:8000. All endpoints except /auth/register and /auth/login require header `Authorization: Bearer <JWT>`. Errors return JSON: `{ "detail": "message" }` with proper status codes (400 validation, 401 unauthorized, 404 not found).

### Auth
- `POST /auth/register` Body: `{name, email, password, shop_name, phone}` -> 201 `{id, name, email, shop_name}`. Duplicate email -> 400.
- `POST /auth/login` Body: `{email, password}` -> 200 `{access_token, token_type: "bearer", user: {id, name, email, shop_name}}`. Wrong credentials -> 401.
- `GET /auth/me` -> 200 current user object.

### Customers (CRUD)
- `POST /customers` Body: `{name, phone, address}` -> 201 customer object including `balance: 0, status: "clear"`.
- `GET /customers?search=&status=` -> 200 list of customers, each with calculated `balance` and `status`. `search` matches name or phone. `status` filter: all | active | overdue | clear.
- `GET /customers/{id}` -> 200 one customer with balance, status, last_payment_date, total_udhaar, total_payment.
- `PUT /customers/{id}` Body: `{name, phone, address}` -> 200 updated customer.
- `DELETE /customers/{id}` -> 200 `{message: "Customer deleted"}` (entries and reminders cascade).

### Ledger Entries (CRUD)
- `POST /customers/{customer_id}/entries` Body: `{type, amount, description, entry_date}` -> 201 entry object plus customer's new balance.
- `GET /customers/{customer_id}/entries` -> 200 list sorted by entry_date, id, each row includes `running_balance`.
- `PUT /entries/{entry_id}` Body: `{type, amount, description, entry_date}` -> 200 updated entry.
- `DELETE /entries/{entry_id}` -> 200 `{message: "Entry deleted"}`.

### Dashboard and Reports (services)
- `GET /dashboard/stats` -> 200 `{total_outstanding, today_udhaar, today_payment, overdue_count, customer_count, recent_entries: [last 5 entries with customer_name]}`.
- `GET /reports/monthly` -> 200 list of last 6 months: `[{month: "2026-12", label: "Dec", total_udhaar, total_payment}]`.
- `GET /reports/top-defaulters` -> 200 top 5 customers by balance.
- `GET /reports/summary` -> 200 `{total_customers, total_outstanding, total_udhaar_all_time, total_payment_all_time, overdue_count, clear_count}`.

### Reminders (service)
- `GET /reminders/overdue` -> 200 list of overdue customers with balance, days_overdue, last_payment_date, ready `message` text, and `whatsapp_link`.
- `POST /reminders/{customer_id}/send` -> 201 creates reminder row with status 'sent', returns it with whatsapp_link.
- `GET /reminders` -> 200 reminder history, newest first.

### Optional AI (Phase 10 only)
- `POST /predict/risk` Body: `{customer_id}` -> 200 `{customer_id, risk_score: 0.0-1.0, risk_label: "low|medium|high", reason}`. Train a small logistic regression on seed-style synthetic data with features: current balance, days since last payment, number of entries, average payment gap. Keep it simple and explainable.

## 8. Frontend Design

Match this design exactly (a clickable mockup of this design was already approved):

Design tokens:
- Primary green: #0f6b4f, hover #12805c, sidebar gradient #0d5c43 to #0a4a36
- Accent amber: #d98a1f (payment actions, badges #e8a33d)
- Danger red: #c0392b (udhaar amounts, overdue)
- WhatsApp green: #25a35a
- Page background: #f4f6f4, cards white, border #dde3de, text #1c2420, muted text #6b7670
- Border radius: cards 12px, buttons/inputs 9px
- Font: system font stack, numbers tabular

Layout:
- Left sidebar (196px, dark green gradient): logo mark (book icon in cream rounded square) + "Shop Ledger" + shop name; nav items Dashboard, Customers, Reminders (with overdue count badge), Reports; logged-in user chip at bottom; Logout button.
- Main area: page header (title, subtitle, action button), content cards.
- Responsive: below 640px sidebar collapses to icon-only, stat cards become 2 columns.

Pages:
1. **Login:** centered card, email, password, login button, link to Register. Demo credentials hint text.
2. **Register:** name, email, password, shop name, phone.
3. **Dashboard:** 4 stat cards (Total Outstanding, Aaj ka Udhaar, Aaj ki Payment, Overdue Customers), Recent Entries list, Overdue list with WhatsApp buttons.
4. **Customers:** search input, status filter, Add Customer button, table (Customer + address, Phone, Balance, Status pill, chevron). Row click opens khata. Edit and delete actions per row with confirmation dialog.
5. **Customer Khata:** back button, customer header card (avatar initials, name, phone, address, last payment, big balance), Add Udhaar (green) and Add Payment (amber) buttons opening EntryModal, WhatsApp Reminder button, entries table (Date, Description, Udhaar, Payment, Running Balance) with edit/delete per entry.
6. **Reminders:** overdue customer cards with balance, days overdue pill, ready message preview in Roman Urdu, WhatsApp Reminder button that opens the wa.me link and marks sent.
7. **Reports:** monthly bar chart (udhaar red bars vs payment green bars, last 6 months, pure CSS bars), top defaulters list, summary numbers, Print Report button (window.print with print-friendly CSS).

EntryModal: type toggle (Udhaar red / Payment green), amount input, description input, date input (default today), Save and Cancel. After save, khata and balance refresh immediately.

Status pills: Overdue = light red, Active = light amber, Clear = light green.

## 9. Detailed Features List

Authentication service:
- F1. Shopkeeper registration with validation and duplicate-email check.
- F2. Login with JWT; token stored in localStorage; Axios interceptor attaches it.
- F3. Protected routes; unauthenticated users are redirected to Login.
- F4. Logout clears token.

Customer management (CRUD):
- F5. Add customer (name, phone, address).
- F6. List customers with calculated balance and status pill.
- F7. Search customers by name or phone.
- F8. Filter customers by status (all, active, overdue, clear).
- F9. Edit customer details.
- F10. Delete customer with confirmation (entries cascade).

Ledger management (CRUD):
- F11. Add udhaar entry with amount, description, date.
- F12. Add payment entry with amount, description, date.
- F13. View complete khata history with running balance per row.
- F14. Edit an entry.
- F15. Delete an entry; balance recalculates automatically.

Balance service:
- F16. Automatic balance calculation from entries (never stored).
- F17. Customer totals: total udhaar, total payment, last payment date.

Dashboard analytics service:
- F18. Total outstanding, today's udhaar, today's payment, overdue count stat cards.
- F19. Recent 5 entries across all customers.
- F20. Overdue customers quick list with WhatsApp buttons.

Reminder/notification service:
- F21. Automatic overdue detection (30-day rule).
- F22. Ready Roman Urdu reminder message per overdue customer.
- F23. One-click WhatsApp link (wa.me) with prefilled message.
- F24. Mark reminder as sent; reminder history saved in database.

Report generation service:
- F25. Monthly udhaar vs payment report (last 6 months) with bar chart.
- F26. Top defaulters report.
- F27. Summary report (totals, counts) and print-friendly report view.

Search and filtering service:
- F28. Customer search by name/phone (backend query parameter).
- F29. Status filtering (backend query parameter).

Optional AI service (Phase 10):
- F30. Payment risk prediction per customer through /predict/risk API, demoed in Swagger.

## 10. Development Phases

### Phase 0 - Project Setup
Tasks: create folder structure (Section 3); start XAMPP MySQL; create backend virtual environment; install dependencies; write requirements.txt; create .env and .env.example; scaffold React app with Vite; install react-router-dom and axios.
Done when: `uvicorn main:app --reload` starts on port 8000, `npm run dev` starts on port 5173, MySQL is running.

### Phase 1 - Database
Tasks: write database/schema.sql (Section 4) and run it; write database/seed.sql with relative dates (Section 6) but insert customers/entries only after the demo user exists; verify tables and foreign keys in MySQL Workbench; take table screenshots for the assignment.
Done when: 4 tables exist with correct columns, keys, and indexes; screenshots saved in docs/screenshots.

### Phase 2 - Backend Core and Auth
Tasks: database.py (engine, session, Base); models.py (4 models); schemas.py; security.py (bcrypt hashing, JWT create/verify, get_current_user dependency); routers/auth.py (register, login, me); main.py with CORS allowing http://localhost:5173; register the demo user; run seed.sql for customers and entries.
Done when: register and login work in Swagger, /auth/me returns the user with token and 401 without token, seed data shows total outstanding 59,500.

### Phase 3 - Customers and Entries CRUD APIs
Tasks: routers/customers.py (full CRUD with balance/status calculation, search, status filter, ownership checks); routers/entries.py (create, list with running balance, update, delete, ownership checks); validation rules from Section 5.
Done when: all customer and entry endpoints pass manual Swagger tests, including wrong-owner 404 and invalid amount 400/422.

### Phase 4 - Services APIs (Dashboard, Reports, Reminders)
Tasks: routers/dashboard.py (stats + recent entries); routers/reports.py (monthly, top-defaulters, summary); routers/reminders.py (overdue list with message + wa.me link, send/mark-sent, history); overdue and status logic in one shared helper.
Done when: /dashboard/stats returns 59,500 outstanding and 4 overdue with seed data; /reminders/overdue returns exactly the 4 overdue customers with correct messages and links; monthly report returns 6 months.

### Phase 5 - Frontend Shell and Auth Pages
Tasks: index.css with design tokens (Section 8); api.js with token interceptor; App.jsx routes with auth guard; Sidebar component with overdue badge; Login and Register pages wired to API; logout.
Done when: user can register, login, see the shell with sidebar, refresh stays logged in, logout returns to Login.

### Phase 6 - Dashboard, Customers, and Khata Pages
Tasks: Dashboard page (stat cards, recent entries, overdue list); Customers page (search, filter, table, add/edit modal, delete confirm); CustomerKhata page (header card, entries table with running balance, EntryModal for add/edit entry, delete entry); all wired to real APIs.
Done when: full CRUD works from the UI and balances update immediately after add/edit/delete.

### Phase 7 - Reminders and Reports Pages
Tasks: Reminders page (overdue cards, message preview, WhatsApp button opens link and marks sent, sent state persists); Reports page (CSS bar chart from /reports/monthly, top defaulters, summary, print button with print CSS).
Done when: reminder flow and reports match API data; print view is clean.

### Phase 8 - Polish
Tasks: loading states, empty states (no customers, no entries, no overdue), error toasts/messages, form validation messages, responsive check at mobile width, favicon and page title "Shop Ledger System".
Done when: no console errors, all forms validate, layout works at 375px width.

### Phase 9 - Testing
Tasks: run through the test checklist in Section 11 in Swagger and UI; fix bugs; export Postman collection; take all assignment screenshots (Section 12).
Done when: every checklist item passes and screenshots are saved.

### Phase 10 - Optional AI Risk Prediction
Tasks: small synthetic training set; logistic regression with scikit-learn; POST /predict/risk endpoint; show risk label on khata page if time allows; demo in Swagger.
Done when: endpoint returns a sensible risk score for seed customers (Allah Ditta high, Imran Ahmed low).

### Phase 11 - Deliverables
Tasks: README with setup/run instructions; project report (Section 13 outline); demo rehearsal using the script in Section 14; final folder cleanup (no .env secrets, no node_modules in submission zip if size matters).
Done when: a fresh clone can be run by following the README, and all deliverables in Section 12 exist.

## 11. Testing Checklist

Auth: register new user; duplicate email rejected; login correct/wrong password; protected endpoint without token returns 401.
Customers: create, list, search by name, search by phone, filter overdue, edit, delete (entries gone too).
Entries: add udhaar (balance increases), add payment (balance decreases), edit amount (balance recalculates), delete entry, amount 0 or negative rejected, future date rejected.
Services: dashboard totals match manual calculation; overdue list has exactly 4 seed customers; reminder send creates history row; monthly report sums match entries; top defaulters order correct.
Ownership: second registered user sees zero customers and cannot open first user's customer by id (404).
UI: login/logout flow, add entry from modal updates khata instantly, WhatsApp button opens wa.me link, print report looks clean, mobile width layout usable.

## 12. Assignment Deliverables and Screenshots

Submit:
1. Complete source code (backend + frontend + database SQL files).
2. Database structure screenshots: each table design in MySQL Workbench + ERD diagram.
3. CRUD demonstration screenshots: add customer, customer list, edit customer, delete confirmation; add entry, khata list, edit entry, delete entry.
4. Service demonstration screenshots: dashboard stats, overdue reminders page, WhatsApp message, monthly report chart.
5. API documentation screenshots: Swagger UI showing all endpoints, one successful request/response per router.
6. Project report (Section 13).
7. Optional: AI model file, /predict/risk Swagger demo screenshot.

## 13. Project Report Outline

1. Title page: Shop Ledger System (Udhaar Khata), student name, SAP ID.
2. Problem statement: paper khata problems in mohalla shops.
3. Proposed solution and objectives.
4. Technologies used and why (FastAPI, MySQL, React, Swagger).
5. Database design: ERD, table descriptions, relationships, balance formula, overdue rule.
6. System architecture diagram and explanation.
7. Implemented functionality: CRUD, five services, dashboard, reports, reminders (with screenshots).
8. API documentation summary (endpoint table, Swagger screenshots).
9. Testing summary.
10. Conclusion and future work (mobile app, SMS reminders, multi-branch).

## 14. Live Demo Script (5 minutes)

1. Login as demo shopkeeper. Show dashboard: Rs 59,500 outstanding, 4 overdue.
2. Open Customers, search "Ramzan", open his khata. Explain running balance.
3. Add a payment entry of Rs 2,000 live. Balance drops from 12,500 to 10,500.
4. Add a new customer and an udhaar entry. Show it in the list.
5. Edit that entry, then delete it. Balance recalculates each time.
6. Open Reminders. Show Allah Ditta (last payment 62 days ago, 32 days overdue), open WhatsApp message preview, mark sent.
7. Open Reports. Show monthly chart and top defaulters.
8. Open Swagger UI. Show endpoints, run GET /dashboard/stats live.
9. Optional: run POST /predict/risk for Allah Ditta and Imran Ahmed, compare risk labels.

## 15. Run Commands

Backend:
```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Swagger UI: http://localhost:8000/docs

Frontend:
```
cd frontend
npm install
npm run dev
```
App: http://localhost:5173

Database: start MySQL in XAMPP, run database/schema.sql, register demo user from Swagger or UI, then run database/seed.sql.

Environment variables (backend/.env):
```
DATABASE_URL=mysql+pymysql://root:@localhost:3306/shop_ledger
JWT_SECRET=change-this-secret
JWT_EXPIRE_HOURS=24
```
