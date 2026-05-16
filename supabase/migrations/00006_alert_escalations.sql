-- ============================================================
-- TREMOR: Escalation workflow (P2 #16)
-- alert_escalations + RLS policies
-- ============================================================

CREATE TABLE public.alert_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.alerts(id),
  escalated_by UUID NOT NULL REFERENCES public.users(id),
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 280),
  priority TEXT NOT NULL DEFAULT 'standard'
    CHECK (priority IN ('standard','urgent')),
  notified_channels TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_escalations_alert ON public.alert_escalations(alert_id);
CREATE INDEX idx_escalations_user ON public.alert_escalations(escalated_by);

ALTER TABLE public.alert_escalations ENABLE ROW LEVEL SECURITY;

-- SELECT: any authenticated user whose preferences include the alert's country
-- (matches alert_responses.responses_read pattern).
CREATE POLICY escalations_read ON public.alert_escalations
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.alerts a
    WHERE a.id = alert_id AND a.country = ANY(
      SELECT unnest(countries) FROM public.user_preferences WHERE user_id = auth.uid()
    )
  ));

-- INSERT: defence-in-depth only. The edge function writes with service role
-- and therefore bypasses this policy. This guards against future direct-client
-- inserts.
CREATE POLICY escalations_insert ON public.alert_escalations
  FOR INSERT WITH CHECK (escalated_by = auth.uid());

-- UPDATE: service role only (edge function patches notified_channels after dispatch).
CREATE POLICY escalations_service_update ON public.alert_escalations
  FOR UPDATE TO service_role USING (true) WITH CHECK (true);
