# Planner 2027 — update notes

This update is an incremental UI/data-model expansion based on the supplied project archive.

## Included in this build
- Persistent light/dark preference in this browser.
- Appointment list (title, date, time) saved to the signed-in user's existing planner document.
- Journal entries with title/date/content and an archive list. The legacy `journal` string remains untouched for backward compatibility.
- New sections for achievements, purchases, obligations, and debts, stored as separate arrays in the same existing user planner document.
- Existing `tasks`, `habits`, `goals`, `journal`, `income`, and `expenses` fields are retained and merged, not replaced.

## Important limitations before production
- Firestore still uses the existing `users/{uid}/planner/current` document. This increment does not yet implement per-month/year document partitioning or automated archive rollover.
- Reminder delivery, weekly/monthly calendar views, recurring task history, installment/payment ledgers, editing records, and complete habit history/statistics are not included yet.
- No Firestore rules were loosened or changed.
- The app's Firestore data must be backed up in Firebase before deploying any schema-changing release. This source ZIP is not a database backup.
- Build verification could not be completed in this environment because npm dependency installation timed out. JSX/TS syntax transpilation completed with zero diagnostics.

## Deploy
After reviewing and testing locally:
1. `npm install`
2. `npm run build`
3. `firebase deploy --only hosting`

Do not upload `.env.local` or service-account credentials to GitHub.
