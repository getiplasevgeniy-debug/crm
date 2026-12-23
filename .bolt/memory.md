# Project memory

## Product intent & audience

- Expo-based client management/CRM mobile app with Russian-language UI, built on Supabase.
- Integrates with a "second CRM" (external CRM system) for analytics and agent data.
- Core features: Clients page, Analytics dashboard, agent list loading, client creation flow, "Передано за сегодня" transfers card, transactions (пополнения, выплаты зарплат, бонусы), audit log.
- Targets feature — admin sets a monthly dollar-amount target per manager; admin sees all managers' targets, each manager sees only their own. Progress auto-computed from the month's transaction sum (remaining amount, completion %, over-achievement %). Stored per manager per month in a `targets` table.

## Brand personality & voice

- Russian-language interface (Клиенты, Аналитика, Передано за сегодня, Таргеты).
- Operational/business tool tone — direct, technical, user-facing error messages.

## Visual design & UX direction

- Clients page and Analytics are primary navigation surfaces; "Таргеты" is a separate tab.
- Transfers card shows data for a selectable date via calendar date picker; header shows "Передано за сегодня" or "Передано за {date}"; refresh button reloads selected day.
- Targets screen: admin presses "Задать" next to a manager to enter amount; shows completion %, colored progress bar, remainder, and "+X% перевыполнение".
- Analytics has a month switcher at top; only one selected month displayed at a time; month switcher pattern shared across screens.
- Error pattern: surface specific failure reasons instead of generic "check connection" text.
- Client notes/description fields accept unlimited text length.

## Decisions, constraints & rationale

- **Unified timezone layer: `Europe/Chisinau`** (migrated from `Europe/Kyiv`). All date display, month boundaries, "today" in reminders, and saved records use it. Existing records with old Kyiv-based dates may need manual correction.
- **Record timestamps now store real creation time** (not fixed noon of selected day). Root cause of "22.12.2026 12:00" bug: records (transactions, bonuses, payouts, audit) saved as "noon" of the chosen day; also `dd.mm.yyyy` date input was parsed incorrectly producing garbage dates — both fixed.
- Earlier fix (retained): transaction dates are stored as-is, no day-shift from timezone conversion on save.
- Targets access rules follow existing RLS pattern (admin sees all, manager read-only own).
- Analytics and agent list share a single server-side function connecting to the second CRM; secrets configured and functions deployed.
- Removed per user requests: month-comparison feature, "Передать нового клиента" card, 500-char server limit on client descriptions.

## Open questions & assumptions

- User may want the month-comparison card re-added; not confirmed.
- External CRM may have its own upstream text-length limit — unconfirmed.
- DST-transition correctness of Chisinau date filtering unverified.
- Existing records saved with wrong (noon/garbage) timestamps may need manual editing; user should verify new transactions show current Chisinau time.
- Full production build in this environment fails only because Supabase keys are unavailable at build time (environment limitation); type-check passes — verify in live preview.