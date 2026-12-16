# Shop Ledger System (Udhaar Khata)

A full-stack digital credit ledger (**Udhaar Khata**) web application built for small neighborhood (*mohalla*) shops in Pakistan. It replaces paper credit registers by letting a shopkeeper manage customers, record udhaar (credit) and payment entries with automatically calculated running balances, detect customers overdue by more than 30 days, send one-click Roman Urdu WhatsApp reminders, view 6-month reports, and check AI-powered payment risk predictions.

---

## Tech Stack

- **Backend:** Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.x, PyMySQL, Pydantic v2, `python-jose` (JWT), `passlib[bcrypt]` (`bcrypt==4.0.1`), `python-dotenv`, `scikit-learn`
- **Database:** MySQL 8 (via XAMPP)
- **Frontend:** React 19, Vite, React Router DOM, Axios, Plain CSS
- **API Testing:** Swagger UI (`http://localhost:8000/docs`) and Postman (`docs/Shop-Ledger-API.postman_collection.json`)

---

## Prerequisites

1. **XAMPP** (with MySQL running on port `3306`)
2. **Python 3.11+**
3. **Node.js 18+** and **npm**

---

## Step-by-Step Setup

### 1. Start MySQL & Create Database Schema
1. Open **XAMPP Control Panel** and start **MySQL**.
2. Open MySQL Workbench or phpMyAdmin (or `mysql` CLI) and run `database/schema.sql`:
   ```sql
   SOURCE database/schema.sql;
   ```
   This creates the `shop_ledger` database and the 4 tables (`users`, `customers`, `ledger_entries`, `reminders`).

### 2. Backend Setup
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```
Edit `backend/.env` and set a secret value for `JWT_SECRET` (keep `DATABASE_URL=mysql+pymysql://root:@localhost:3306/shop_ledger` and `JWT_EXPIRE_HOURS=24`).

Start the FastAPI server:
```powershell
uvicorn main:app --reload --port 8000
```
- API Base URL: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`

### 3. Register Demo User & Load Seed Data
1. Register the demo shopkeeper via Swagger UI (`POST /auth/register`) or the UI Register page (`/register`):
   - **Name:** `Ahmad Ali`
   - **Email:** `ahmad@shop.com`
   - **Password:** `123456`
   - **Shop Name:** `Ahmad General Store`
   - **Phone:** `0300-1234567`
2. Now run `database/seed.sql` in MySQL:
   ```sql
   SOURCE database/seed.sql;
   ```
   This inserts 8 customers with relative dates (`DATE_SUB(CURDATE(), ...)`) totaling **Rs 59,500** outstanding and **4** overdue customers.

### 4. Frontend Setup
In a new terminal:
```powershell
cd frontend
npm install
npm run dev
```
- Web App URL: `http://localhost:5173`

---

## Demo Login Credentials

- **Email:** `ahmad@shop.com`
- **Password:** `123456`

---

## Reset to Clean Demo Data (Under 2 Minutes)

If you added test customers, entries, or sent reminders during rehearsal and want to restore the exact initial demo state (8 customers, Rs 59,500 outstanding, 4 overdue):

1. Make sure XAMPP **MySQL** (port `3306`) and the **Backend** (`uvicorn main:app --port 8000`) are running.
2. Run the following commands from the project root:
   ```powershell
   # 1. Drop and recreate the database schema
   C:\xampp\mysql\bin\mysql.exe -u root -e "DROP DATABASE IF EXISTS shop_ledger;"
   Get-Content database\schema.sql -Raw | C:\xampp\mysql\bin\mysql.exe -u root

   # 2. Register the demo shopkeeper through the API
   $body = '{"name":"Ahmad Ali","email":"ahmad@shop.com","password":"123456","shop_name":"Ahmad General Store","phone":"0300-1234567"}'
   Invoke-RestMethod -Uri "http://localhost:8000/auth/register" -Method Post -ContentType "application/json" -Body $body

   # 3. Load the 8 demo customers and entries
   Get-Content database\seed.sql -Raw | C:\xampp\mysql\bin\mysql.exe -u root
   ```
3. Refresh the browser and log in again with `ahmad@shop.com` / `123456`.

---

## Automated Tests

Install test dependencies (`pytest`, `httpx`) in the backend virtual environment and run:

```powershell
cd backend
venv\Scripts\activate
pip install pytest httpx
pytest
```

---

## API Endpoints

### Health
- `GET /` — Health check (`{"status": "ok"}`)

### Auth
- `POST /auth/register` — Register a new shopkeeper (`201`)
- `POST /auth/login` — Login and receive Bearer JWT (`200`)
- `GET /auth/me` — Get currently authenticated shopkeeper (`200`)

### Customers (JWT Required)
- `POST /customers` — Create customer (`201`)
- `GET /customers?search=&status=` — List customers with calculated balance & status (`all | active | overdue | clear`)
- `GET /customers/{customer_id}` — Get customer detail with totals and `last_payment_date`
- `PUT /customers/{customer_id}` — Update customer details
- `DELETE /customers/{customer_id}` — Delete customer (cascades entries and reminders)

### Ledger Entries (JWT Required)
- `POST /customers/{customer_id}/entries` — Add `udhaar` or `payment` entry (`201`)
- `GET /customers/{customer_id}/entries` — List entries sorted by `entry_date, id` with `running_balance`
- `PUT /entries/{entry_id}` — Update an entry
- `DELETE /entries/{entry_id}` — Delete an entry

### Dashboard, Reports & Reminders (JWT Required)
- `GET /dashboard/stats` — Total outstanding, today's udhaar/payment, overdue count, recent 5 entries
- `GET /reports/monthly` — Last 6 months udhaar vs payment totals
- `GET /reports/top-defaulters` — Top 5 customers by positive balance
- `GET /reports/summary` — All-time totals and customer status counts
- `GET /reminders/overdue` — Overdue customers (> 30 days) with Roman Urdu message & `wa.me` link
- `POST /reminders/{customer_id}/send` — Log reminder as `sent` (`201`)
- `GET /reminders` — Reminder history (newest first)

### Optional AI Risk Prediction (JWT Required)
- `POST /predict/risk` — Predict customer default risk (`risk_score`, `risk_label`, `reason`)
