# Shop Ledger System (Udhaar Khata) — Viva Preparation Guide

---

## 1. 2-Minute Spoken Introduction Script

> "Assalam-o-Alaikum Sir/Ma'am. My project is the **Shop Ledger System (Udhaar Khata)**, built by Ahmad Ali (SAP ID 70153508).  
> In Pakistan, small *mohalla* shops still track customer credit (*udhaar*) in paper registers. Pages get lost, calculations go wrong, customers dispute entries, and shopkeepers forget who is overdue.  
> My web application solves this using **FastAPI** on the backend, **MySQL** for the database, and **React 19 with Vite** on the frontend.  
> A shopkeeper registers and logs in securely using **JWT authentication** and **bcrypt** password hashing. They can perform **full CRUD** on both **Customers** and **Ledger Entries** (`udhaar` and `payment`).  
> Instead of storing a balance column that could go out of sync, the system **always calculates the balance dynamically** from ledger entries (`SUM(udhaar) - SUM(payment)`), along with a running balance for every row in the customer's khata.  
> Beyond CRUD, the project implements **five meaningful services**: automatic balance calculation, a live dashboard with today's closing (*Aaj ka Hisaab*), a **30-day overdue detector with one-click Roman Urdu WhatsApp reminders** (`wa.me` links without any paid API), **6-month reports with CSS bar charts, CSV export, and print views**, and **search/filtering/sorting**.  
> Finally, for distinction, I also added an **AI Risk Prediction endpoint** (`POST /predict/risk`) using **scikit-learn Logistic Regression** that scores each customer as low, medium, or high risk from their real khata history."

---

## 2. File-by-File Explanation

### Backend (`backend/`)
- **`main.py`**: Creates the FastAPI app, configures CORS for `http://localhost:5173` and `5174`, registers all 7 routers, and exposes `GET /`.
- **`database.py`**: Reads `DATABASE_URL` from `.env`, creates the SQLAlchemy `engine`, `SessionLocal`, `Base`, and `get_db()` dependency.
- **`models.py`**: Defines the 4 SQLAlchemy ORM models (`User`, `Customer`, `LedgerEntry`, `Reminder`) matching `database/schema.sql`.
- **`schemas.py`**: Pydantic v2 schemas for request validation (`amount > 0`, `entry_date <= today`, Pakistani mobile `03xxxxxxxxx` normalization, password >= 6 chars) and JSON responses (`Decimal` converted to `float`).
- **`security.py`**: `bcrypt` hashing via `passlib`, HS256 JWT creation/decoding via `python-jose`, and `get_current_user` dependency (returns `401` on missing/invalid tokens).
- **`helpers.py`**: Shared business logic: `calculate_customer_metrics()` (balance, status, totals, `days_overdue`), `get_owned_customer()` / `get_owned_entry()` (`404` ownership guard), and WhatsApp link/message formatters.
- **`routers/auth.py`**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`.
- **`routers/customers.py`**: Full Customer CRUD (`POST`, `GET` with `search` & `status`, `GET /{id}`, `PUT /{id}`, `DELETE /{id}`).
- **`routers/entries.py`**: Full Ledger Entry CRUD (`POST /customers/{id}/entries`, `GET /customers/{id}/entries` with `running_balance`, `PUT /entries/{id}`, `DELETE /entries/{id}`).
- **`routers/dashboard.py`**: `GET /dashboard/stats` (total outstanding, today's udhaar/payment, overdue count, recent 5 entries).
- **`routers/reports.py`**: `GET /reports/monthly` (6 months), `GET /reports/top-defaulters` (top 5 with address), `GET /reports/summary`, `GET /reports/daily` (`Aaj ka Hisaab`).
- **`routers/reminders.py`**: `GET /reminders/overdue`, `POST /reminders/{id}/send` (validates balance > 0, logs `sent`), `GET /reminders` (history).
- **`routers/predict.py`**: Optional AI `POST /predict/risk` using lazy-loaded `scikit-learn` Logistic Regression (`503` fallback if unavailable).
- **`tests/`**: `pytest` suite (`test_helpers.py`, `test_schemas.py`, `test_predict.py`, `test_api_smoke.py`).

### Frontend (`frontend/src/`)
- **`api.js`**: Axios instance using `VITE_API_URL`, request interceptor attaching `Bearer <token>`, response interceptor clearing session on `401`, and `getApiErrorMessage()`.
- **`utils.js`**: Shared `formatMoney()` (commas + paisa only when needed), `getInitials()`, `normalizePakistaniPhone()`, and `downloadCsv()`.
- **`App.jsx`**: React Router routes with `ProtectedLayout` redirecting unauthenticated users to `/login`.
- **`index.css`**: Design tokens (`#0f6b4f`, `#d98a1f`, `#c0392b`, `#25a35a`, `#f4f6f4`), responsive `<640px` sidebar collapse, and `@media print` styles.
- **`components/Sidebar.jsx`**: Dark green gradient sidebar, live overdue badge (refreshes on route change and `"ledger:refresh"` events), user chip, Logout.
- **`components/CustomerModal.jsx`**, **`EntryModal.jsx`**, **`ConfirmDialog.jsx`**: Accessible modals (Escape to close, autofocus, inline validation).
- **`pages/Login.jsx` & `Register.jsx`**: Auth pages with validation and demo credentials hint.
- **`pages/Dashboard.jsx`**: 4 stat cards, `+ Add Entry` customer-picker flow, Recent Entries, Overdue list with WhatsApp button.
- **`pages/Customers.jsx`**: 300ms debounced search, status filter, sort dropdown, CSV export, keyboard-accessible rows.
- **`pages/CustomerKhata.jsx`**: Header card, AI risk pill, Udhaar/Payment/WhatsApp/Print Statement buttons, entry search & month filter, running balance table.
- **`pages/Reminders.jsx`**: Overdue cards with Roman Urdu preview, 7-day `"Reminder Sent"` cooldown, and Reminder History table.
- **`pages/Reports.jsx`**: Summary cards, `Aaj ka Hisaab` daily closing, 6-month CSS bar chart, Top Defaulters, CSV export, and Print Report.

---

## 3. Database Design Defense

- **4 Normalized Tables (3NF):** `users` → `customers` → `ledger_entries` & `reminders`.
- **No Redundant Balance Column:** Storing `balance` on `customers` violates 3NF and risks stale data if an entry is edited or deleted. Computing `SUM(udhaar) - SUM(payment)` from `ledger_entries` guarantees 100% accuracy.
- **Referential Integrity:** Foreign keys use `ON DELETE CASCADE` so deleting a customer cleanly removes their entries and reminders.
- **Constraints:** `DECIMAL(10,2)` for exact money precision, `ENUM('udhaar','payment')`, `CHECK (amount > 0)`, and `UNIQUE(email)` on `users`.
- **30-Day Overdue Rule:** A customer is `overdue` if `balance > 0` AND (`last_payment_date` is > 30 days ago OR never paid and `first_udhaar_date` is > 30 days old).

---

## 4. Authentication & Ownership

- **Password Hashing:** `passlib` with `bcrypt==4.0.1` hashes passwords with a random salt; plain passwords are never stored.
- **JWT:** `POST /auth/login` issues an `HS256` token signed with `JWT_SECRET` expiring in `JWT_EXPIRE_HOURS` (24h).
- **Ownership Isolation:** `get_current_user` extracts `user_id` from the token. Every customer/entry/reminder query filters by `Customer.user_id == current_user.id`. Accessing another user's ID returns `404` (not `403`) so attackers cannot even enumerate valid IDs.

---

## 5. Five Services & Code Locations

1. **Automatic Balance & Running Balance:** `backend/helpers.py` (`calculate_customer_metrics`), `backend/routers/entries.py` (`list_entries`).
2. **Dashboard & Daily Closing Analytics:** `backend/routers/dashboard.py`, `backend/routers/reports.py` (`/reports/daily`).
3. **Overdue Detection & WhatsApp Reminders:** `backend/helpers.py`, `backend/routers/reminders.py`.
4. **Reports, Charts, CSV & Print:** `backend/routers/reports.py`, `frontend/src/pages/Reports.jsx`, `frontend/src/utils.js`.
5. **Search, Filter & Sort:** `backend/routers/customers.py`, `frontend/src/pages/Customers.jsx`, `frontend/src/pages/CustomerKhata.jsx`.

---

## 6. WhatsApp Reminder Without a Paid API

- Paid WhatsApp Business APIs require Meta business verification and per-message fees.
- Instead, we use WhatsApp's official **`https://wa.me/<phone>?text=<url-encoded>`** universal link.
- Because `wa.me` rejects local `03xx-...` numbers, `format_whatsapp_phone()` strips dashes/spaces and replaces the leading `0` with `92` (e.g. `0301-1234567` → `923011234567`).
- Clicking **WhatsApp Reminder** calls `POST /reminders/{id}/send` to log it in MySQL, opens the prefilled Roman Urdu message in WhatsApp, and enforces a 7-day `"Reminder Sent"` cooldown in the UI.

---

## 7. AI Model Explanation (Simple Words)

- `POST /predict/risk` uses **Logistic Regression** (`scikit-learn`) inside a `StandardScaler` + `LogisticRegression` `Pipeline`.
- On first call (lazy-loaded so the API never crashes if `sklearn` is missing), `train_risk_model()` generates 240 synthetic khata profiles using **5 features**: current balance, days since last payment, total entries, average payment gap, and payment-to-udhaar ratio.
- It outputs a probability (`0.0`–`1.0`) mapped to `low` (< 0.40), `medium` (0.40–0.69), or `high` (>= 0.70) with a plain-English reason. Zero-balance customers always return `low` (`0.05`).

---

## 8. 20 Likely Viva Questions & Short Answers

1. **Why didn't you store `balance` in the `customers` table?**  
   To prevent data inconsistency when entries are edited or deleted; calculating from `ledger_entries` is always accurate.
2. **Why `DECIMAL(10,2)` instead of `FLOAT` in MySQL?**  
   `FLOAT` has binary rounding errors for money; `DECIMAL(10,2)` stores exact paisa.
3. **Why convert `Decimal` to `float` in Pydantic responses?**  
   FastAPI's JSON encoder needs `float` (or string) for clean numeric JSON serialization.
4. **How do you prevent User A from seeing User B's customers?**  
   Every query checks `Customer.user_id == current_user.id` from the JWT and returns `404` if not matched.
5. **Why return `404` instead of `403` for another user's customer?**  
   Returning `404` avoids leaking whether that customer ID exists in the database.
6. **Why did you pin `bcrypt==4.0.1`?**  
   Newer `bcrypt` versions removed an internal attribute that `passlib` expects, causing runtime errors.
7. **Where is the JWT stored in the browser and how is it sent?**  
   Stored in `localStorage` and attached as `Authorization: Bearer <token>` by an Axios request interceptor in `api.js`.
8. **What happens if a token expires or is invalid?**  
   Backend returns `401`, and the Axios response interceptor clears `localStorage` and redirects to `/login`.
9. **How does the 30-day overdue rule work if a customer has never made a payment?**  
   It checks days since their `first_udhaar_date`; if > 30 days and `balance > 0`, they are `overdue`.
10. **What does `days_overdue = 32` mean for Allah Ditta?**  
    His last payment was 62 days ago, which is 32 days past the 30-day grace limit (`62 - 30 = 32`).
11. **Why do you convert `0301-1234567` to `923011234567`?**  
    WhatsApp's `wa.me` links require international format without leading `0` or dashes.
12. **What happens when you delete a customer?**  
    `ON DELETE CASCADE` in MySQL automatically deletes all their `ledger_entries` and `reminders`.
13. **How does `seed.sql` avoid hardcoding `user_id = 1`?**  
    It runs `SELECT id INTO @uid FROM users WHERE email = 'ahmad@shop.com' LIMIT 1;` and uses `@uid`.
14. **Why does filtering entries on CustomerKhata not break `running_balance`?**  
    `running_balance` is computed by the backend on the full sorted history before the frontend filters the display.
15. **Why did you use `StandardScaler` before `LogisticRegression`?**  
    Because balance (`0–25000`) and payment ratio (`0–1`) are on very different scales; scaling lets both contribute fairly.
16. **What happens if `scikit-learn` is not installed on a machine?**  
    `predict.py` lazy-loads `sklearn`, so CRUD/Auth/Reports still run normally and `/predict/risk` returns `503`.
17. **Why use pure CSS for the 6-month bar chart instead of Chart.js?**  
    To keep the frontend lightweight, dependency-free, and easy to print cleanly with `@media print`.
18. **How do you prevent stale search results when typing fast in Customers?**  
    We debounce input by 300ms and track a `requestSeqRef` counter to ignore out-of-order responses.
19. **How is the database reset before a live demo?**  
    Drop DB → run `schema.sql` → register `ahmad@shop.com` → run `seed.sql` (takes ~4.5 seconds).
20. **How did you test the backend?**  
    With 14 `pytest` tests (`tests/`) plus live Swagger/API verification against MySQL.
