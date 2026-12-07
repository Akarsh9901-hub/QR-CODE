-- Lightweight real-time cross-device sync table for Dhruti's Cafe & Fine Dine
-- Allows customer phones, Owner Admin Dashboard (/admin), and Kitchen Display (/kitchen)
-- to sync orders, tables, and UPI/WhatsApp settings in real time.

CREATE TABLE IF NOT EXISTS public.dhrutis_sync_state (
  key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dhrutis_sync_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.dhrutis_sync_state TO anon, authenticated;

DROP POLICY IF EXISTS "Allow public read sync state" ON public.dhrutis_sync_state;
CREATE POLICY "Allow public read sync state"
ON public.dhrutis_sync_state
FOR SELECT
USING (key IN ('orders', 'tables', 'settings', 'service_requests'));

DROP POLICY IF EXISTS "Allow public insert sync state" ON public.dhrutis_sync_state;
CREATE POLICY "Allow public insert sync state"
ON public.dhrutis_sync_state
FOR INSERT
WITH CHECK (key IN ('orders', 'tables', 'settings', 'service_requests'));

DROP POLICY IF EXISTS "Allow public update sync state" ON public.dhrutis_sync_state;
CREATE POLICY "Allow public update sync state"
ON public.dhrutis_sync_state
FOR UPDATE
USING (key IN ('orders', 'tables', 'settings', 'service_requests'))
WITH CHECK (key IN ('orders', 'tables', 'settings', 'service_requests'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'dhrutis_sync_state'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.dhrutis_sync_state;
  END IF;
END $$;
