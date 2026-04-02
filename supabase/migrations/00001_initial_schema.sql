-- ============================================================
-- TREMOR: Initial Schema
-- Build Spec Section 3 + Addendum M6, M9, M12
-- ============================================================

-- USERS & ACCESS

CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  organisation TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','programme_manager','security_analyst','donor','researcher')),
  onboarding_complete BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  countries TEXT[] NOT NULL DEFAULT '{}',
  admin1_filter TEXT[] DEFAULT '{}',
  severity_threshold TEXT DEFAULT 'elevated' CHECK (severity_threshold IN ('watch','elevated','high','critical')),
  briefing_type TEXT DEFAULT 'programme' CHECK (briefing_type IN ('programme','security','executive')),
  notification_channels TEXT[] DEFAULT '{email}',
  theme TEXT DEFAULT 'auto' CHECK (theme IN ('dark','light','auto')),
  risk_tolerance NUMERIC DEFAULT 0.05,
  pause_cost TEXT DEFAULT 'moderate' CHECK (pause_cost IN ('minimal','moderate','severe')),
  field_staff_per_district INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ALERTS & RESPONSES

CREATE TABLE public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  geo_key TEXT NOT NULL,
  admin2 TEXT NOT NULL,
  admin1 TEXT,
  country TEXT NOT NULL,
  region TEXT,
  composite_types INTEGER NOT NULL,
  composite_types_list TEXT[] NOT NULL,
  baseline_multiplier NUMERIC,
  surprise_score NUMERIC,
  is_novel BOOLEAN DEFAULT FALSE,
  severity TEXT NOT NULL CHECK (severity IN ('watch','elevated','high','critical')),
  empirical_probability NUMERIC,
  spillover_districts JSONB DEFAULT '[]',
  detected_week TEXT NOT NULL,
  detected_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','responded','expired','escalated','retracted')),
  function_tag TEXT CHECK (function_tag IN ('STRATEGIC','CONCURRENT','PROSPECTIVE')),
  pipeline_run_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_alerts_country ON public.alerts(country);
CREATE INDEX idx_alerts_status ON public.alerts(status);
CREATE INDEX idx_alerts_detected_week ON public.alerts(detected_week);

CREATE TABLE public.alert_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.alerts(id),
  responded_by UUID NOT NULL REFERENCES public.users(id),
  response_type TEXT NOT NULL CHECK (response_type IN ('posture_adjustment','programme_modification','programme_pause','no_action')),
  actions_taken JSONB NOT NULL DEFAULT '[]',
  first_action_at TIMESTAMPTZ,
  response_complete_at TIMESTAMPTZ,
  beneficiary_impact INTEGER DEFAULT 0,
  violence_outcome TEXT CHECK (violence_outcome IN ('materialised','did_not_materialise','too_early','undetermined')),
  outcome_contamination TEXT CHECK (outcome_contamination IN ('clean','intervention_present','undetermined')),
  notes TEXT,
  submitted_offline BOOLEAN DEFAULT FALSE,
  offline_queued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_responses_alert ON public.alert_responses(alert_id);

-- PROGRAMME PRESENCE (separate, stricter RLS)

CREATE TABLE public.programme_presence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL,
  admin2 TEXT NOT NULL,
  admin1 TEXT,
  grantee_name TEXT NOT NULL,
  programme_type TEXT,
  beneficiary_count INTEGER,
  status TEXT DEFAULT 'active',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- NOTIFICATIONS & DELIVERY TRACKING

CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.notification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES public.alerts(id),
  user_id UUID REFERENCES public.users(id),
  channel TEXT NOT NULL CHECK (channel IN ('realtime','push','sms','email','ussd')),
  status TEXT NOT NULL CHECK (status IN ('sent','delivered','failed','bounced','queued')),
  error_message TEXT,
  dispatched_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_at TIMESTAMPTZ
);
CREATE INDEX idx_notif_alert ON public.notification_log(alert_id);
CREATE INDEX idx_notif_channel ON public.notification_log(channel);

-- COMMUNITY SENTINEL NETWORK

CREATE TABLE public.sentinel_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country TEXT NOT NULL,
  admin2 TEXT NOT NULL,
  admin1 TEXT,
  observation_type TEXT NOT NULL CHECK (observation_type IN (
    'military_movement','road_closure','market_closure',
    'displacement','recruitment','governance_disruption','other'
  )),
  source_channel TEXT CHECK (source_channel IN ('ussd','sms','dashboard')),
  observed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sentinel_district ON public.sentinel_observations(country, admin2);
CREATE INDEX idx_sentinel_time ON public.sentinel_observations(observed_at);

-- OBSERVABILITY & SYSTEM

CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  metadata JSONB DEFAULT '{}',
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_audit_user ON public.audit_log(user_id);
CREATE INDEX idx_audit_time ON public.audit_log(created_at);

CREATE TABLE public.pipeline_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type TEXT NOT NULL CHECK (run_type IN ('weekly','quarterly','manual')),
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  duration_seconds NUMERIC,
  events_ingested INTEGER DEFAULT 0,
  composite_weeks_detected INTEGER DEFAULT 0,
  alerts_generated INTEGER DEFAULT 0,
  alerts_by_severity JSONB DEFAULT '{}',
  notifications_dispatched JSONB DEFAULT '{}',
  notifications_failed JSONB DEFAULT '{}',
  data_freshness_days INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]',
  warnings JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.system_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_by UUID REFERENCES public.users(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.system_config (key, value) VALUES
  ('composite_threshold', '2'),
  ('demo_mode', 'false'),
  ('pipeline_stale_days', '10'),
  ('sms_critical_only', 'true');

INSERT INTO public.system_config (key, value) VALUES ('adaptation_framework', '{
  "rules": [
    {
      "condition": {"min_types": 3, "min_baseline": 5},
      "programme_type": "group_activities",
      "has_security_officer": true,
      "actions": ["Reduce group size", "Shift to trusted venues", "Increase check-in frequency"]
    },
    {
      "condition": {"min_types": 3, "min_baseline": 5},
      "programme_type": "group_activities",
      "has_security_officer": false,
      "actions": ["Pause public activities", "Maintain individual contacts only", "Switch to remote"]
    },
    {
      "condition": {"min_types": 2, "min_baseline": 3},
      "programme_type": "individual_support",
      "actions": ["Continue with heightened check-ins", "Reduce travel", "Verify communication channels"]
    },
    {
      "condition": {"min_types": 2, "min_baseline": 3},
      "programme_type": "capacity_building",
      "actions": ["Switch to remote modalities", "Consolidate to fewer locations"]
    }
  ]
}');

CREATE TABLE public.district_combination_history (
  geo_key TEXT NOT NULL,
  combination_hash TEXT NOT NULL,
  occurrence_count INTEGER DEFAULT 1,
  last_seen_week TEXT,
  PRIMARY KEY (geo_key, combination_hash)
);

CREATE TABLE public.pipeline_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES public.pipeline_runs(id),
  output_type TEXT NOT NULL CHECK (output_type IN (
    'headline_metrics', 'lead_lag', 'sensitivity', 'calibration_table',
    'actor_profiles', 'transport_map', 'validation_report'
  )),
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
