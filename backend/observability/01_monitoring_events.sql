-- Observabilidade operacional não bloqueante para SOS, geolocalização e áudio.
CREATE TABLE IF NOT EXISTS public.monitoring_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  alert_id uuid REFERENCES public.emergency_alerts(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_events_alert_created
  ON public.monitoring_events(alert_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_monitoring_events_type_created
  ON public.monitoring_events(event_type, created_at DESC);

ALTER TABLE public.monitoring_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Monitoring events insert own" ON public.monitoring_events;
CREATE POLICY "Monitoring events insert own" ON public.monitoring_events
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

DROP POLICY IF EXISTS "Monitoring events read own" ON public.monitoring_events;
CREATE POLICY "Monitoring events read own" ON public.monitoring_events
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Monitoring events read management" ON public.monitoring_events;
CREATE POLICY "Monitoring events read management" ON public.monitoring_events
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.staff s
      WHERE s.id = auth.uid()
        AND s.is_active = true
        AND s.role IN ('operator', 'supervisor', 'admin')
    )
  );
