# Shop Ledger System - Verification Report and Rating

Verified: 16 December 2026, by Sheeezu, live on the laptop (XAMPP MySQL running, backend started and tested through real API calls, pytest run, frontend build and lint run). Project: Documents/projects/credit-ledger.

## Live verification evidence (actual values)

- Backend health: GET / returned {"status": "ok"}.
- Login: ahmad@shop.com / 123456 succeeded, user Ahmad Ali, shop Ahmad General Store.
- Dashboard stats: total_outstanding 59500, overdue_count 4, customer_count 8, today_udhaar 500, today_payment 3200, recent entries 5. Seed demo-day activity fix works.
- Customers: 8 customers, balances and statuses exact (Ramzan 12500 overdue, Shazia 3200 active, Allah Ditta 18750 overdue, Imran 0 clear, Naseem 5600 overdue, Ghulam 8200 active, Rukhsana 1450 active, Tariq 9800 overdue).
- Overdue reminders: 4 customers, days_overdue 32/21/15/5, all WhatsApp links start with https://wa.me/92.
- Ramzan khata: 6 entries, last running balance 12500.
- Monthly report: 6 months Jul to Dec. Top defaulter Allah Ditta 18750 with address Near Jamia Masjid.
- Daily report endpoint: today_udhaar 500, today_payment 3200, net 2700, entries 3, top payment Ghulam Mustafa 2000.
- AI predict: Allah Ditta score 1.0 high, Imran Ahmed 0.05 low, Muhammad Ramzan 0.85 high.
- Security: request without token returned 401.
- Automated tests: pytest 14 passed.
- Frontend: production build succeeded, lint 0 errors (11 warnings, setState-in-effect style warnings only).
- Git: repository initialized, 4 commits, submission zip clean (no .env, venv, node_modules, dist inside zip).

## Ticket completion

- P0: T-01 live run DONE and verified above. T-03 reset procedure in README, rehearsal itself is manual. T-02 screenshots NOT DONE: docs/screenshots still contains only README.md, zero PNG files, and REPORT.md references screenshot files that do not exist.
- P1 T-04 to T-15: all verified in code and live behavior (idempotent schema/seed, WhatsApp recording from Khata/Dashboard, 7-day reminder cooldown, reminder balance validation, top-defaulter address, customers header total, sidebar badge refresh, Postman predict request, doc/version fixes, seed descriptions and today activity, pytest suite, lazy AI loading).
- P2 T-16 to T-23: all verified in code (phone validation/normalization, Decimal money and Advance label, debounced search and sorting, dashboard customer picker, modal Escape handling, VITE_API_URL and CORS 5173/5174 with strictPort, shared utils and git, overdue label clarity).
- P3 T-24 to T-28: all present (print statement, reminder history UI, CSV export on Customers and Reports, daily closing report, khata search/month filter with running-balance note).
- Reporting: T-29 report updated with real live values, T-30 VIVA.md exists, T-31 submission zip exists and is clean. One leftover: REPORT.md architecture diagram still says React 18 in one line while everything else correctly says React 19.

Score: 30 of 31 tickets done. The only open ticket is T-02 screenshots.

## Rating against the assignment rubric (20 marks)

- Problem identification and project design (2.5): 2.5. Real local problem, unique title versus classmates, clear scope.
- Database design and connectivity (2.5): 2.5. Four normalized tables, foreign keys with cascade, indexes, ENUM and CHECK constraints, live MySQL connectivity verified.
- CRUD operations (5): 5. Full create/read/update/delete on customers and ledger entries, verified live.
- Additional service (5): 5. Far beyond one service: JWT authentication with ownership, automatic balance and running balance, 30-day overdue detection, WhatsApp reminders with history, dashboard analytics, monthly/top-defaulter/daily reports, search/filter/sort, CSV export, print statement, and AI risk prediction.
- API development and testing (2.5): 2.5. Swagger UI, Postman collection, validation, correct status codes, 14 automated tests passing.
- Documentation and demonstration (2.5): 1.5 today. README, report, and viva sheet are strong, but the assignment explicitly requires database, CRUD, service, and Swagger screenshots and none exist yet. Capturing the 19 screenshots raises this to 2.5.

Total today: 19 / 20. After screenshots: 19.5 to 20 / 20, assuming the live demo and viva explanation go well.

## Overall project rating: 90 / 100 today

- Code quality: 92. Clean structure, shared business logic, comments, consistent naming.
- Completeness: 95. Every planned feature plus P3 extras implemented.
- Verification: 90. Live API, tests, and build verified. UI was not visually re-checked in this pass.
- Documentation: 80. Strong README/report/viva, dragged down by missing screenshots and one React 18 leftover line.
- Demo readiness: 85. Data is clean and reset procedure exists; screenshots and one full rehearsal remain.

After screenshots and one rehearsal: approximately 95 / 100.

## Remaining actions before submission

1. Capture the 19 screenshots in docs/screenshots/README.md with exact filenames, including DB tables and ERD. This is the only blocker left.
2. Fix the single React 18 line in REPORT.md architecture diagram to React 19.
3. Rehearse the 5-minute demo once from DEV-PLAN Section 14, then reset to clean seed data using the README procedure.
4. Rebuild the submission zip after screenshots are added, and confirm screenshots are inside the zip.
5. Optional: clear the 11 lint warnings and delete frontend/dist after final build (dist is gitignored and not in the zip, so this is cosmetic).
