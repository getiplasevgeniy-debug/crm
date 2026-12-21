# Project memory

## Product intent & audience

- Expo-based client management/CRM mobile app with Russian-language UI, built on Supabase.
- Integrates with a "second CRM" (external CRM system) for analytics and agent data.
- Core features: Clients page, Analytics dashboard, agent list loading, client creation flow, "Передано за сегодня" transfers card, transactions (пополнения, выплаты зарплат).
- New: Targets feature — admin sets a monthly dollar-amount target per manager; admin sees all managers' targets, each manager sees only their own. Progress auto-computed from the month's transaction sum (remaining amount, completion %, and over-achievement % when exceeded). Targets are stored per manager per month.

## Brand personality & voice

- Russian-language interface (Клиенты, Аналитика, Передано за сегодня, Таргеты).
- Operational/business tool tone — direct, technical, user-facing error messages.

## Visual design & UX direction

- Clients page and Analytics are primary navigation surfaces; "Таргеты" is a new tab.
- Transfers card shows data for a selectable date via calendar date picker; header shows "Передано за сегодня" or "Передано за {date}"; refresh button reloads selected day.
- Targets screen: admin presses "Задать" next to a manager to enter amount; shows completion %, colored progress bar, remainder, and "+X% перевыполнение"; month switcher consistent with other screens.
- Analytics has a month switcher at top; only one selected month displayed at a time.
- Error pattern: surface specific failure reasons instead of generic "check connection" text.
- Client notes/description fields accept unlimited text length.

## Decisions, constraints & rationale

- Server-side date filtering for transfers uses Kyiv (Europe/Kyiv) timezone — fixes late-evening transfers being attributed to the wrong day.
- Fixed transaction date-shift bug: dates (пополнения, зарплаты) were stored a day earlier due to timezone conversion on save; now the selected date is stored as-is.
- Targets stored in a new `targets` table in Supabase, keyed per manager per month; access rules follow existing RLS security pattern (admin sees all, manager read-only own).
- Analytics and agent list share a single server-side function connecting to the second CRM; secrets configured and functions deployed.
- Month-comparison feature was removed per user request.
- 500-character server limit on client descriptions removed (CRM rejected long descriptions).
- "Передать нового клиента" informational card removed per user request.

## Open questions & assumptions

- User may want the month-comparison card re-added; not confirmed.
- External CRM may have its own upstream text-length limit — unconfirmed.
- Assumed second CRM credentials are valid; Supabase credentials valid.
- Correctness of date filtering across DST transitions unverified; the new transaction date storage should be verified by user in preview (set a target, add a пополнение).
- Full production build in this environment fails only because Supabase keys are unavailable at build time (environment limitation); type-check passes — verify in live preview.