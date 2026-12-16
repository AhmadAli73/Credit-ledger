# Antigravity Fix Prompts - Shop Ledger System

How to use: Put TICKETS.md and DEV-PLAN.md in the project folder (Documents/projects/credit-ledger). Paste Prompt A first. Antigravity must stop and report after each prompt. Only then paste the next prompt. Never paste two prompts together.

---

## Prompt A - P0 Blockers: Run Live, Screenshots, Demo (copy from here)

Read DEV-PLAN.md and TICKETS.md in this folder completely before doing anything. You implemented this Shop Ledger System project phase by phase. A review found the code is complete but the project has never run end-to-end because MySQL is not installed on this laptop. Your job now is ONLY the P0 tickets T-01, T-02, and T-03 from TICKETS.md. Do not refactor code and do not add features.

T-01: Get MySQL running and verify live.
1. Check whether XAMPP or MySQL is installed. If not, tell me exactly what to install and stop until I confirm it is installed. Do not silently install large software without telling me.
2. Once MySQL is running on port 3306, run database/schema.sql. Start the backend. Register the demo user ahmad@shop.com / 123456 through the API. Run database/seed.sql. Start the frontend.
3. Verify and report actual values: login works; dashboard total outstanding is Rs 59,500; overdue count is 4; customers list shows 8; Muhammad Ramzan khata has 6 entries and running balance ends at 12,500; reminders page shows 4 overdue customers with wa.me links starting https://wa.me/92; reports chart loads 6 months; Swagger UI at http://localhost:8000/docs shows all endpoints; POST /predict/risk returns high for Allah Ditta and low for Imran Ahmed.
4. If anything fails, fix only the cause, keep DEV-PLAN.md as the source of truth, and re-verify. List every bug you found and fixed.

T-02: Screenshots. Capture the 19 screenshots named exactly as in docs/screenshots/README.md, with clean seed data visible. Tell me which ones I must capture manually in MySQL Workbench and guide me step by step for those. Do not fake screenshots.

T-03: Demo rehearsal and reset. Walk through the Section 14 demo script in DEV-PLAN.md in the real UI and confirm every step works. Add a tested reset procedure to README.md (drop database, run schema, register demo user, run seed) so clean data can be restored in under 2 minutes. Restore clean seed data after rehearsal.

Then STOP and report:
1. MySQL setup status and how it was started.
2. Live verification table with expected vs actual values.
3. Bugs found and fixed.
4. Screenshot status: which exist, which I must capture manually.
5. Demo rehearsal result and reset procedure location.
Wait for my next prompt. Do not start P1 tickets yet.

(copy until here)

---

## Prompt B - P1 Fixes: Correctness Tickets T-04 to T-15 (copy from here)

Continue with the Shop Ledger System. P0 tickets are complete and the project runs live with clean seed data. Now implement ONLY the P1 fix tickets T-04 to T-15 from TICKETS.md, in ticket order. Read each ticket fully before coding it. DEV-PLAN.md remains the source of truth for endpoints, field names, and business rules. Do not add new features and do not refactor unrelated code.

Summary of what you will fix:
- T-04: schema.sql and seed.sql safe to re-run without errors or duplicate data.
- T-05: Khata and Dashboard WhatsApp buttons record the reminder through POST /reminders/{id}/send and are hidden/disabled at zero balance.
- T-06: Reminder sent state only blocks resending for 7 days, with last-sent date shown.
- T-07: Reminder send endpoint returns 400 for zero/negative balance.
- T-08: Top defaulters include address in API and UI.
- T-09: Customers header total does not change with search/filter.
- T-10: Sidebar overdue badge refreshes after actions without reload.
- T-11: Postman collection gains POST /predict/risk and a working token variable flow.
- T-12: Documentation/version fixes: README React version, frontend README, stale comments, requirements.txt without BOM keeping bcrypt==4.0.1, package name/version.
- T-13: Seed descriptions on all entries and demo-day activity so today cards are non-zero, balances unchanged at Rs 59,500 and 4 overdue.
- T-14: Automated pytest tests saved in backend/tests covering helpers, schemas, and predict labels; document how to run them.
- T-15: AI model lazy-loads so the API starts even if scikit-learn fails; predict returns 503 in that case.

Rules:
- After each ticket, run the relevant verification yourself (API calls, UI check, or pytest) and note the actual result.
- Keep seed totals exact after T-04 and T-13: 8 customers, Rs 59,500, 4 overdue.
- If a ticket cannot be done as written, stop and explain instead of improvising a different design.

Then STOP and report ticket by ticket: T-04 to T-15, each with files changed, verification result with actual values, and any problem faced. Wait for my next prompt. Do not start P2 tickets yet.

(copy until here)

---

## Prompt C - P2 Improvements: Tickets T-16 to T-23 (copy from here)

Continue with the Shop Ledger System. P0 and P1 tickets are complete and verified. Now implement ONLY the P2 improvement tickets T-16 to T-23 from TICKETS.md, in ticket order. Read each ticket fully before coding it. Do not change API paths or business rules from DEV-PLAN.md. Do not add features beyond these tickets.

Summary of what you will improve:
- T-16: Pakistani mobile validation and normalization in API and UI.
- T-17: Decimal money input, consistent paisa formatting, Advance label for negative balance.
- T-18: Customer search debounce with stale-response protection, plus sort options (balance, name, overdue first).
- T-19: Dashboard Add Entry opens a customer picker then the entry modal, stats refresh after save.
- T-20: Modal Escape-to-close, autofocus, aria labels, keyboard-accessible table rows.
- T-21: VITE_API_URL env support with fallback, frontend/.env.example, Vite strictPort 5173, CORS allows 5173 and 5174.
- T-22: Shared frontend utils for formatMoney/getInitials, delete frontend/dist, initialize git with correct ignores and first commit. Confirm .env is not committed.
- T-23: Overdue label shows both last-payment days and days overdue.

Verify each ticket in the browser or API as appropriate, including mobile width 375px for T-20 and a fast-typing search test for T-18. Confirm seed totals are still Rs 59,500 and 4 overdue at the end.

Then STOP and report ticket by ticket: T-16 to T-23, each with files changed and verification result. Wait for my next prompt. Do not start P3 tickets yet.

(copy until here)

---

## Prompt D - P3 New Implementations: Tickets T-24 to T-28 (copy from here)

Continue with the Shop Ledger System. P0, P1, and P2 tickets are complete and verified. Now implement ONLY the P3 new-feature tickets T-24 to T-28 from TICKETS.md, one ticket at a time in order. Read each ticket fully before coding it. Keep the existing design tokens and code style. Every new feature must work with the existing JWT ownership rules.

Summary of what you will build:
- T-24: Print customer statement button and print view on the Khata page.
- T-25: Reminder history section on the Reminders page using GET /reminders.
- T-26: CSV export buttons for Customers and monthly Reports.
- T-27: Daily closing (Aaj ka Hisaab) summary with backend support if needed.
- T-28: Khata entry search and month filter that never corrupts running balance.

After each ticket, verify it live in the browser with seed data and note actual values. If any ticket risks breaking the demo or submission deadline, tell me before implementing it and let me decide to skip it.

Then STOP and report ticket by ticket: T-24 to T-28, each with files changed, how it works in simple words for my viva, and verification result. Wait for my next prompt.

(copy until here)

---

## Prompt E - Reporting and Final Submission: Tickets T-29 to T-31 (copy from here)

Continue with the Shop Ledger System. All implementation tickets are complete and verified. Now do ONLY the reporting tickets T-29 to T-31 from TICKETS.md. Do not add features.

T-29: Update docs/REPORT.md with live evidence. Embed or reference the real screenshots from docs/screenshots, replace the pending live-verification text with actual test results and values, correct any version claims, and make sure every claim in the report is backed by a screenshot or a verified number.

T-30: Create docs/VIVA.md with: 2-minute spoken introduction script, file-by-file explanation of backend and frontend, database design defense (tables, relationships, normalization, balance formula, overdue rule), authentication explanation (bcrypt, JWT, ownership), the five services and where their code lives, WhatsApp reminder explanation without an API, AI model explanation in simple words, and 20 likely viva questions with short answers.

T-31: Final submission package. Create a clean submission zip with source code, database SQL, docs, screenshots, Postman collection, and README. Exclude .env, venv, node_modules, dist, and __pycache__. Unzip it in a fresh folder and verify the README steps run it from scratch: MySQL, schema, register, seed, backend, frontend, login, dashboard numbers correct.

Then STOP and give me the final report:
1. Reporting tickets status with file locations.
2. Submission zip name, size, and contents list.
3. Fresh-run verification result with actual dashboard values.
4. Anything still missing that only I can do manually.
