# Shop Ledger System - Heavy Visual E2E Testing Report

Date: 16 December 2026
Environment: Linux VM, MariaDB 10.11 (MySQL-compatible) installed and running,
real `database/schema.sql` and `database/seed.sql` executed, FastAPI backend on
port 8000, Vite frontend on port 5173, Playwright Chromium driving the real UI.
Demo login: ahmad@shop.com / 123456. Seed verified exact before testing:
Rs 59,500 outstanding, 4 overdue, 8 customers, today udhaar Rs 500,
today payment Rs 3,200.

OpenCode CLI 1.19.6 was installed on the test VM but has no authenticated model
provider (0 credentials), so all fixes were made directly instead of through
OpenCode. No credentials were copied from any other machine.

## Result: 70 / 70 browser checks passed

Areas clicked through and verified in the real UI:

- Auth: protected-route redirect to /login, login page, wrong-password error,
  register page, invalid-email and short-password validation, successful
  registration, duplicate-email rejection, logout, protected redirect after logout.
- Dashboard: stat cards (59,500 / 500 / 3,200 / 4), recent entries, overdue list,
  sidebar shop name and overdue badge = 4, Add Entry customer picker
  (open, search, Escape close, full add-entry flow).
- Customers: 8 seed rows, header total, search by name, status filters
  (overdue = 4, clear = 1), sort by balance, CSV export download contents,
  add customer modal, invalid Pakistani phone blocked, edit customer,
  delete confirmation with cancel and confirm.
- Khata (Muhammad Ramzan): Rs 12,500 balance, 6 entries, running balance,
  AI Risk High (85%) pill, entry description search, month filter,
  print-statement print-media preview.
- Entries CRUD on a throwaway customer: add udhaar, amount-0 validation,
  future-date validation, add payment, edit entry, delete entry,
  balances verified after every step (1000 -> 600 -> 500 -> 1000 -> clear).
- Reminders: 4 overdue cards, Roman Urdu message preview with shop name and
  balance, days-ago/days-overdue label, history section, WhatsApp send flow
  (wa.me/92 link intercepted in test so no real message was sent),
  Reminder Sent state and history entry after sending.
- Khata WhatsApp button opens the correct wa.me/923009999999 link for the
  throwaway customer and records the reminder.
- Reports: summary cards, Aaj ka Hisaab daily closing, 6-month chart,
  top defaulters with addresses, CSV export, print-media preview.
- Swagger UI: endpoint list loads, Authorize with JWT works,
  GET /dashboard/stats executed with 200 and exact seed values,
  GET /reminders/overdue executed with 200 and wa.me links.
  The JWT is masked in the captured screenshots.
- Responsive: 375px width dashboard and customers pages have no horizontal
  page overflow.
- Console: only the two expected errors from deliberate wrong-password (401)
  and duplicate-email (400) tests. No other console or page errors.

Mutation tests used a throwaway customer and a throwaway registered shopkeeper.
Seed data was restored afterwards and re-verified exact
(59500 / 500 / 3200 / 4 overdue / 8 customers).

## Failures found during testing and resolution

No application code failures remained at the end. Issues hit during the run
were test-environment or test-script issues, each verified and resolved:

1. Swagger UI blank in the VM browser because the jsDelivr CDN is unreachable
   through the VM egress proxy (ERR_TUNNEL_CONNECTION_FAILED). The app itself
   is correct; Swagger assets were served locally to the test browser only.
   On a normal internet connection the default FastAPI Swagger page loads.
2. WhatsApp popup URL became a chrome-error page because wa.me is unreachable
   from the VM. The generated links were verified correct by intercepting
   wa.me requests in the test browser.
3. Three checks initially failed on text casing (CSS text-transform renders
   "AI Risk: High" and "Days Ago"); the UI was correct, checks were made
   case-insensitive.
4. Future-date validation was first tested by setting the date input value
   through JavaScript, bypassing React state. Retested with a real fill:
   validation blocks future dates correctly in UI and API.

## Fixes committed from this testing round

- docs/REPORT.md: architecture diagram corrected from React 18 to React 19.
- docs/screenshots/: all 19 assignment screenshots captured with exact
  filenames. UI and Swagger shots are Playwright captures of the running app
  with clean seed data. DB table shots 01-04 are clean structure renders read
  live from MariaDB information_schema; 05-erd.png is the ERD diagram.
  JWT masked in Swagger execute screenshots.
- docs/screenshots/README.md: capture methods updated to match reality.

## Final automated checks

- Backend pytest: 14 passed.
- Frontend production build: succeeded.
- Frontend lint: 0 errors, 11 warnings (oxlint react set-state-in-effect and
  purity style warnings in data-loading effects; no functional impact).
- Seed state after restore: exact demo values confirmed through the API.
