CREATE TABLE IF NOT EXISTS public.loans (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  collection_type text NOT NULL CHECK (collection_type IN ('weekly', 'monthly')),
  loan_number text NOT NULL,
  area_street text NOT NULL,
  borrower_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  occupation text NOT NULL DEFAULT '',
  start_date text NOT NULL,
  end_date text NOT NULL,
  principal_amount numeric NOT NULL DEFAULT 0 CHECK (principal_amount >= 0),
  initial_balance numeric NOT NULL DEFAULT 0 CHECK (initial_balance >= 0),
  search_tags text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE IF NOT EXISTS public.collection_cycles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  kizhamai text NOT NULL,
  maatham text NOT NULL,
  varudam integer NOT NULL,
  order_index integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE IF NOT EXISTS public.cycle_entries (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cycle_id text NOT NULL,
  loan_id text NOT NULL,
  opening_balance numeric NOT NULL DEFAULT 0 CHECK (opening_balance >= 0),
  slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cycle_id, loan_id),
  FOREIGN KEY (user_id, cycle_id) REFERENCES public.collection_cycles(user_id, id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, loan_id) REFERENCES public.loans(user_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_loans_user_type ON public.loans (user_id, collection_type);
CREATE INDEX IF NOT EXISTS idx_cycles_user_order ON public.collection_cycles (user_id, order_index);
CREATE INDEX IF NOT EXISTS idx_entries_user_cycle ON public.cycle_entries (user_id, cycle_id);
CREATE INDEX IF NOT EXISTS idx_entries_user_loan ON public.cycle_entries (user_id, loan_id);

REVOKE ALL ON public.loans, public.collection_cycles, public.cycle_entries FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loans, public.collection_cycles, public.cycle_entries TO authenticated;

ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cycle_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "loans_select_own" ON public.loans
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "loans_insert_own" ON public.loans
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "loans_update_own" ON public.loans
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "loans_delete_own" ON public.loans
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "cycles_select_own" ON public.collection_cycles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "cycles_insert_own" ON public.collection_cycles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "cycles_update_own" ON public.collection_cycles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "cycles_delete_own" ON public.collection_cycles
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "entries_select_own" ON public.cycle_entries
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "entries_insert_own" ON public.cycle_entries
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "entries_update_own" ON public.cycle_entries
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "entries_delete_own" ON public.cycle_entries
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);
