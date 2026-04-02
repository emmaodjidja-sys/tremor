-- ============================================================
-- TREMOR: Row Level Security Policies
-- Build Spec Section 4: Four-tier data classification
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programme_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sentinel_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.district_combination_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_outputs ENABLE ROW LEVEL SECURITY;

-- USERS
CREATE POLICY users_read_own ON public.users
  FOR SELECT USING (id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY users_admin_write ON public.users
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- USER_PREFERENCES
CREATE POLICY prefs_own ON public.user_preferences
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY prefs_admin_read ON public.user_preferences
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- ALERTS (INTERNAL tier)
CREATE POLICY alerts_country ON public.alerts
  FOR SELECT USING (
    country = ANY(
      SELECT unnest(countries) FROM public.user_preferences WHERE user_id = auth.uid()
    )
  );
CREATE POLICY alerts_service_insert ON public.alerts
  FOR INSERT WITH CHECK (true);

-- ALERT_RESPONSES
CREATE POLICY responses_insert ON public.alert_responses
  FOR INSERT WITH CHECK (responded_by = auth.uid());
CREATE POLICY responses_read ON public.alert_responses
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.alerts a
    WHERE a.id = alert_id AND a.country = ANY(
      SELECT unnest(countries) FROM public.user_preferences WHERE user_id = auth.uid()
    )
  ));
CREATE POLICY responses_update ON public.alert_responses
  FOR UPDATE USING (
    responded_by = auth.uid()
    AND created_at > NOW() - INTERVAL '24 hours'
  );

-- PROGRAMME_PRESENCE (CONFIDENTIAL tier)
CREATE POLICY programme_country_pm ON public.programme_presence
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.user_preferences up ON u.id = up.user_id
    WHERE u.id = auth.uid()
    AND u.role IN ('programme_manager', 'admin')
    AND country = ANY(up.countries)
  ));

-- AUDIT_LOG (append-only)
CREATE POLICY audit_insert ON public.audit_log
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY audit_read_admin ON public.audit_log
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- PIPELINE_RUNS
CREATE POLICY pipeline_read ON public.pipeline_runs
  FOR SELECT USING (true);
CREATE POLICY pipeline_insert ON public.pipeline_runs
  FOR INSERT WITH CHECK (true);

-- SYSTEM_CONFIG
CREATE POLICY config_read ON public.system_config
  FOR SELECT USING (true);
CREATE POLICY config_write ON public.system_config
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- SENTINEL_OBSERVATIONS
CREATE POLICY sentinel_insert ON public.sentinel_observations
  FOR INSERT WITH CHECK (true);
CREATE POLICY sentinel_read ON public.sentinel_observations
  FOR SELECT USING (
    country = ANY(
      SELECT unnest(countries) FROM public.user_preferences WHERE user_id = auth.uid()
    )
  );

-- PUSH_SUBSCRIPTIONS
CREATE POLICY push_own ON public.push_subscriptions
  FOR ALL USING (user_id = auth.uid());

-- NOTIFICATION_LOG
CREATE POLICY notif_read ON public.notification_log
  FOR SELECT USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- DISTRICT_COMBINATION_HISTORY
CREATE POLICY combo_read ON public.district_combination_history
  FOR SELECT USING (true);
CREATE POLICY combo_write ON public.district_combination_history
  FOR ALL USING (true);

-- PIPELINE_OUTPUTS
CREATE POLICY pipeline_outputs_read ON public.pipeline_outputs
  FOR SELECT USING (true);
CREATE POLICY pipeline_outputs_write ON public.pipeline_outputs
  FOR INSERT WITH CHECK (true);
