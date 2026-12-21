/*
# Monthly manager targets (таргеты)

1. New Tables
- `manager_targets` — месячный таргет для менеджера:
  - `id` (uuid, primary key)
  - `manager_id` (uuid, not null, ссылка на managers, CASCADE)
  - `month` (text, формат 'YYYY-MM', не null) — месяц, на который задан таргет
  - `target_amount` (numeric(14,2), not null, >= 0) — целевая сумма пополнений на месяц
  - `created_at` / `updated_at` (timestamptz)
  - UNIQUE (manager_id, month) — один таргет на менеджера в месяц (для повторной установки используется upsert).

2. Security
- RLS enabled on `manager_targets`.
- Админ (app_metadata.role = 'admin'): полный CRUD.
- Менеджер: SELECT только своих таргетов (manager_id = current_manager_id()).
- GRANT: authenticated (SELECT/INSERT/UPDATE/DELETE), service_role (all).

3. Notes
- Таргеты задаются администратором для каждого менеджера на каждый месяц.
- Прогресс: сумма транзакций менеджера за месяц уменьшает остаток таргета;
  при превышении показывается процент перевыполнения.
*/

CREATE TABLE IF NOT EXISTS public.manager_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id uuid NOT NULL REFERENCES public.managers(id) ON DELETE CASCADE,
  month text NOT NULL CHECK (month ~ '^[0-9]{4}-[0-9]{2}$'),
  target_amount numeric(14,2) NOT NULL CHECK (target_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (manager_id, month)
);

CREATE INDEX IF NOT EXISTS idx_manager_targets_month ON public.manager_targets(month);
CREATE INDEX IF NOT EXISTS idx_manager_targets_manager ON public.manager_targets(manager_id);

ALTER TABLE public.manager_targets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.manager_targets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manager_targets TO service_role;

DROP POLICY IF EXISTS "admin_all_manager_targets" ON public.manager_targets;
CREATE POLICY "admin_all_manager_targets" ON public.manager_targets
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "manager_select_own_targets" ON public.manager_targets;
CREATE POLICY "manager_select_own_targets" ON public.manager_targets
  FOR SELECT TO authenticated
  USING (manager_id = public.current_manager_id());