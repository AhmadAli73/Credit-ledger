# Shop Ledger System - Review Tickets

Review date: 16 December 2026
Project reviewed: Documents/projects/credit-ledger (Antigravity implementation of DEV-PLAN.md)
Reviewer note: Code quality is good and the plan was followed closely. The main risk is not code, it is that the project has never run end-to-end because MySQL is not installed on the laptop. Fix P0 first.

## Overall verdict

- Backend: complete. All endpoints from DEV-PLAN exist, ownership checks return 404, balance/status/overdue logic is shared in helpers.py, wa.me links convert 03xx to 92xx, bcrypt is pinned to 4.0.1, JWT auth is correct.
- Frontend: complete. All 7 pages and 4 components exist, design matches the approved mockup, loading/empty/error states exist, print CSS and responsive CSS exist, production build succeeded (dist exists).
- Database: schema.sql and seed.sql are correct on paper but have never been executed. MySQL/XAMPP is not installed on the laptop (no mysqld, no service, no C:\xampp). The project report itself admits live verification is pending.
- Deliverables: README, REPORT.md, and Postman collection exist. Zero of the 19 assignment screenshots exist. No automated tests are saved in the repo. No git repository.

---

## P0 - Blockers (submission and demo will fail without these)

### T-01 [Blocker] Install MySQL and run the project end-to-end for the first time
- Evidence: No MySQL/MariaDB/XAMPP found on the laptop; ports 3306/8000/5173 not listening; docs/REPORT.md Testing Summary says live verification is pending.
- Fix: Install XAMPP (recommended, matches README and assignment expectation) or MySQL 8. Start MySQL. Run database/schema.sql. Start backend. Register demo user ahmad@shop.com / 123456. Run database/seed.sql. Start frontend. Login and verify: dashboard total outstanding Rs 59,500, overdue count 4, customers 8, Ramzan khata running balance ends at 12,500, reminders list has 4 customers with wa.me/92 links, reports chart loads, Swagger shows all endpoints, POST /predict/risk returns high for Allah Ditta and low for Imran Ahmed.
- Acceptance: Every number above verified live in browser and Swagger; any bug found becomes a new ticket and is fixed before screenshots.

### T-02 [Blocker] Capture all 19 assignment screenshots plus ERD
- Evidence: docs/screenshots contains only README.md checklist, no PNG files. REPORT.md references screenshot filenames that do not exist.
- Fix: After T-01, capture screenshots 01 to 19 exactly as named in docs/screenshots/README.md. DB table screenshots and ERD from MySQL Workbench (install Workbench if needed, or phpMyAdmin structure views plus a drawn ERD exported as PNG). UI and Swagger screenshots from the running app with clean seed data.
- Acceptance: 19 PNG files exist with exact names, seed numbers visible (59,500 / 4 overdue), no test data in screenshots.

### T-03 [Blocker] Demo rehearsal and clean-data reset procedure
- Evidence: Demo script exists in DEV-PLAN Section 14 but has never been rehearsed live.
- Fix: Rehearse the full 5-minute demo twice. Write a reset procedure (drop database, run schema, register demo user, run seed) in README so data can be restored to clean state before evaluation in under 2 minutes.
- Acceptance: Demo completes without errors twice; reset procedure tested once.

## P1 - Fixes (correctness and consistency)

### T-04 [Fix] Make schema.sql and seed.sql safe to re-run
- Evidence: schema.sql uses CREATE TABLE without IF NOT EXISTS, so a second run errors. seed.sql inserts 8 customers every run, so a second run duplicates data and totals break.
- Fix: Add IF NOT EXISTS to tables. In seed.sql, first delete existing demo customers for the demo user (cascade removes entries/reminders) or guard inserts with existence checks. Keep relative dates and email lookup.
- Acceptance: Running schema.sql then seed.sql twice in a row still gives 8 customers, Rs 59,500, 4 overdue.

### T-05 [Fix] WhatsApp buttons on Khata and Dashboard must record the reminder
- Evidence: CustomerKhata.jsx builds the wa.me link locally and never calls POST /reminders/{id}/send, so reminder history and sent state are not recorded. Dashboard WhatsApp button also only opens the link. Khata button shows even when balance is 0, producing a message saying Rs 0 is due.
- Fix: Khata and Dashboard WhatsApp actions call POST /reminders/{customer_id}/send (same as Reminders page) and open the returned whatsapp_link. Hide or disable the button when balance is 0.
- Acceptance: Sending from Khata, Dashboard, or Reminders all create a reminders row and Reminders page shows Reminder Sent.

### T-06 [Fix] Reminder "sent" state must allow resending later
- Evidence: Reminders.jsx disables the button forever if any sent reminder exists in history for that customer. Next month the shopkeeper can never remind again from the UI.
- Fix: Treat a reminder as recently sent only if sent within the last 7 days. After that, show the WhatsApp Reminder button again with "Last sent on <date>" text.
- Acceptance: Old sent reminder does not block a new reminder; recent sent reminder still shows sent state.

### T-07 [Fix] Reminder send endpoint should validate balance
- Evidence: POST /reminders/{customer_id}/send succeeds for clear/active customers and creates a message saying Rs 0 is due.
- Fix: Return 400 if balance is 0 or negative. Allow sending for any positive balance (not only overdue), because a shopkeeper may remind early.
- Acceptance: Clear customer returns 400; overdue and active positive-balance customers succeed.

### T-08 [Fix] Top defaulters must include address end-to-end
- Evidence: DEV-PLAN and mockup show address in Top Defaulters. TopDefaulterItem schema has no address field, reports.py does not return it, Reports.jsx shows phone instead.
- Fix: Add address to TopDefaulterItem, return it in /reports/top-defaulters, display address (fallback phone) in Reports.jsx.
- Acceptance: API response and UI both show address for top defaulters.

### T-09 [Fix] Customers header total must not change with search/filter
- Evidence: Customers.jsx computes total outstanding from the filtered list, so searching one customer makes the header claim that is the total outstanding.
- Fix: Either label it "Showing X customers, filtered total Rs Y" or fetch the real total from /dashboard/stats for the header. Preferred: real total from dashboard stats, filtered count shown separately.
- Acceptance: Header total stays Rs 59,500 regardless of search/filter with seed data.

### T-10 [Fix] Sidebar overdue badge must refresh
- Evidence: Sidebar.jsx fetches /dashboard/stats once on mount. After adding a payment that clears an overdue customer, the badge stays wrong until reload.
- Fix: Refetch badge on route change, and/or after reminder/entry actions via a simple custom event or context. Keep it simple and explainable.
- Acceptance: Clearing an overdue customer updates the badge without page reload.

### T-11 [Fix] Postman collection is missing the AI endpoint
- Evidence: Collection has 20 requests and zero mention of /predict/risk, while the API has 21 endpoints including health and predict.
- Fix: Add POST /predict/risk request with demo customer id, ensure login request saves token to a collection variable and other requests use it.
- Acceptance: Collection imports cleanly, login sets token, every endpoint in DEV-PLAN Section 7 has a request.

### T-12 [Fix] Documentation and version mismatches
- Evidence: README says React 18 but package.json has React 19. frontend/README.md is still the Vite template. App.jsx comment says pages will be added in Phases 6 and 7. backend/requirements.txt starts with a UTF-8 BOM and is a full pip freeze with transitive packages. package.json name is "frontend", version 0.0.0.
- Fix: Correct README versions to actual installed versions. Replace frontend/README.md with project-specific notes or delete it. Remove stale comments. Re-save requirements.txt as UTF-8 without BOM, keeping bcrypt==4.0.1 pinned. Rename package to shop-ledger-frontend, version 1.0.0.
- Acceptance: No doc claims a version or state that contradicts the code; pip install -r requirements.txt works in a fresh venv.

### T-13 [Fix] Seed data should show demo-day activity and descriptions
- Evidence: Most seed entries have NULL description, and no entry is dated today, so dashboard "Aaj ka Udhaar" and "Aaj ki Payment" show Rs 0 on demo day, unlike the approved mockup.
- Fix: Add short descriptions to all seed entries. Move Imran Ahmed's final payment and Ghulam Mustafa's payment to CURDATE() (today) and add a small today udhaar for Shazia Bibi adjusted so all balances and totals stay exactly the same (59,500, 4 overdue). Document the change in seed comments.
- Acceptance: Dashboard today cards are non-zero on any demo day; balances unchanged.

### T-14 [Fix] Save automated tests in the repo
- Evidence: REPORT.md claims offline unit verification, but no test files exist anywhere in the project. A teacher asking "show me your tests" gets nothing.
- Fix: Add backend/tests with pytest: helpers (balance, status, overdue boundary at 30/31 days, wa.me conversion, reminder message), schemas (amount > 0, future date, invalid email, short password), predict labels for seed-like profiles. Add API smoke tests with FastAPI TestClient and a test database if practical. Add pytest and httpx to a requirements-dev note. Document how to run tests in README.
- Acceptance: pytest passes; test files are in the submission.

### T-15 [Fix] AI model must not break the whole API if scikit-learn fails
- Evidence: predict.py imports sklearn and trains at import time. If sklearn is missing or broken on the demo machine, the entire backend fails to start, including CRUD.
- Fix: Lazy-load and train the model on first /predict/risk call inside try/except. If unavailable, return 503 with a clear message while all other endpoints keep working.
- Acceptance: Backend starts and CRUD works even if sklearn import is forced to fail; predict works normally when sklearn is present.

## P2 - Improvements (quality, UX, robustness)

### T-16 [Improvement] Validate and normalize Pakistani mobile numbers
- Evidence: Customer phone accepts any non-blank text in schema and UI. Invalid numbers silently produce broken wa.me links.
- Fix: Validate pattern for Pakistani mobiles (03xxxxxxxxx with optional dashes) in Pydantic schema and CustomerModal, normalize storage to 03xx-xxxxxxx format, show a clear error otherwise.
- Acceptance: Invalid phone rejected in UI and API; valid formats normalize consistently; wa.me links always start 923.

### T-17 [Improvement] Money handling: Decimal input, paisa formatting, advance balance
- Evidence: Entry amount is float in schemas. formatMoney uses toLocaleString without fixed decimals, so paisa display is inconsistent. Negative balance (customer paid advance) displays as negative red/green amount with status clear and no explanation.
- Fix: Use Decimal in entry schemas. Format money with commas and 2 decimals only when paisa exist, consistently everywhere. Label negative balance as "Advance" in khata and customers list.
- Acceptance: Rs 100.50 entry displays correctly everywhere; advance payment shows Advance label, not a confusing negative due amount.

### T-18 [Improvement] Customer search debounce and sorting
- Evidence: Customers.jsx calls the API on every keystroke with no debounce or abort, so slow responses can overwrite newer results. List is always ordered by id.
- Fix: Debounce search by 300ms and ignore stale responses. Add sort options: Balance high to low, Name A-Z, Overdue first. Sorting can be frontend-side on fetched data.
- Acceptance: Typing fast never shows stale results; sort options work with search and filter combined.

### T-19 [Improvement] Dashboard Add Entry should start an entry flow
- Evidence: Dashboard "+ Add Entry" button only navigates to Customers page, which feels broken in a demo.
- Fix: Open a small customer-picker modal on Dashboard, then open EntryModal for the chosen customer, then refresh dashboard stats. Or rename the button honestly. Preferred: picker modal, it demos better.
- Acceptance: From Dashboard, shopkeeper can add an entry in under 3 clicks and stats update.

### T-20 [Improvement] Modal and table accessibility
- Evidence: Modals do not close on Escape, do not autofocus first field, and clickable table rows are not keyboard accessible.
- Fix: Escape closes modals, autofocus first input, aria-labels on icon/action buttons, rows focusable with Enter to open.
- Acceptance: Full add-entry flow usable with keyboard only.

### T-21 [Improvement] Configurable API URL and port safety
- Evidence: frontend api.js hardcodes http://localhost:8000. Backend CORS only allows localhost:5173. If Vite starts on 5174 because 5173 is busy, the app breaks with CORS errors during demo.
- Fix: Use import.meta.env.VITE_API_URL with localhost:8000 fallback, add frontend/.env.example. Set Vite server port 5173 with strictPort true so failure is loud, and allow both 5173 and 5174 in CORS for safety.
- Acceptance: App works with default setup and with VITE_API_URL changed; port conflict produces a clear error, not silent CORS failure.

### T-22 [Improvement] Code cleanup and version control
- Evidence: formatMoney and getInitials are duplicated across pages. frontend/dist build output sits in the project folder. There is no git repository, so one bad edit can lose working code before submission.
- Fix: Extract shared helpers to frontend/src/utils.js. Delete dist from the project folder (build again when needed). Initialize git, confirm .env, venv, node_modules, dist are ignored, make the first commit.
- Acceptance: No duplicated helper functions; git status clean after commit; submission folder has no build output or secrets.

### T-23 [Improvement] Overdue days label clarity
- Evidence: Backend days_overdue means days beyond the 30-day limit (Allah Ditta: last payment 62 days ago, days_overdue 32). UI only says "32 days overdue", which a teacher may read as last payment 32 days ago.
- Fix: Show both in Reminders and Dashboard: "Last payment 62 days ago · 32 days overdue". Keep backend definition unchanged and documented.
- Acceptance: No ambiguity in demo; numbers match DEV-PLAN example.

## P3 - New Implementations (extra value if time allows)

### T-24 [New] Print customer statement from Khata page
- Why: Shops give customers a printed hisaab. Report already lists PDF receipt as future work; a print view is easy and impressive.
- Fix: Print Statement button on CustomerKhata with print CSS showing shop name, customer details, entries table, balance, and date. Reuse Reports print approach.
- Acceptance: Print preview is a clean one-customer statement.

### T-25 [New] Reminder history section in UI
- Why: GET /reminders exists but no page shows history, so the service looks half-finished.
- Fix: Add reminder history list at the bottom of Reminders page: customer, message, sent date/time, status.
- Acceptance: After sending a reminder, it appears in history without reload.

### T-26 [New] CSV export for customers and monthly report
- Why: Report generation service becomes stronger; teachers like export.
- Fix: Export CSV buttons on Customers (name, phone, address, balance, status) and Reports (monthly totals). Frontend-generated CSV download is enough.
- Acceptance: CSV opens correctly in Excel with correct totals.

### T-27 [New] Daily closing (Aaj ka Hisaab) summary
- Why: Real shops close the day with total udhaar, total payment, net. Fits the domain perfectly.
- Fix: Dashboard card or Reports section: today's udhaar, today's payment, net, number of entries today, top payment of the day. Backend endpoint GET /reports/daily or extend dashboard stats.
- Acceptance: Numbers match today's entries exactly.

### T-28 [New] Khata entry search and date filter
- Why: Long khatas need finding old entries in demo and real use.
- Fix: Search box filtering entries by description, and month filter dropdown on CustomerKhata. Frontend-side filtering is acceptable; running balance must remain based on full history, with a note when filtered.
- Acceptance: Filtering never corrupts running balance values.

## Reporting and Submission

### T-29 [Reporting] Update REPORT.md with live evidence
- Evidence: Report references missing screenshots, claims AI scores without live run, and admits live verification pending.
- Fix: After T-01 and T-02, embed or reference real screenshots, replace pending testing text with actual live test results and values, correct React version, add ERD image reference.
- Acceptance: Every claim in the report is backed by a screenshot or a live-verified number.

### T-30 [Reporting] Viva preparation sheet in docs
- Fix: Add docs/VIVA.md with 2-minute introduction script, file-by-file explanation, database design defense, five services explanation, and 20 likely questions with short answers.
- Acceptance: Student can rehearse viva from this one file.

### T-31 [Reporting] Final submission package checklist
- Fix: Create submission zip containing source code, database SQL, docs, screenshots, Postman collection, README. Exclude .env, venv, node_modules, dist, __pycache__. Verify zip opens and README steps work from the unzipped copy.
- Acceptance: Clean zip, no secrets, fresh-run verified from unzipped copy.
