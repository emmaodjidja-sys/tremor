export type Role = "admin" | "programme_manager" | "security_analyst" | "donor" | "researcher";

export type Severity = "watch" | "elevated" | "high" | "critical";

export type AlertStatus = "active" | "responded" | "expired" | "escalated" | "retracted";

export type FunctionTag = "STRATEGIC" | "CONCURRENT" | "PROSPECTIVE";

export type TrafficLightColor = "GREEN" | "AMBER" | "RED";

export type Theme = "dark" | "light" | "auto";

export type BriefingType = "programme" | "security" | "executive";

export type ResponseType = "posture_adjustment" | "programme_modification" | "programme_pause" | "no_action";

export type EscalationPriority = "standard" | "urgent";

export type ObservationType =
  | "military_movement"
  | "road_closure"
  | "market_closure"
  | "displacement"
  | "recruitment"
  | "governance_disruption"
  | "other";

export type NotificationChannel = "realtime" | "push" | "sms" | "email" | "ussd";

export interface User {
  id: string;
  email: string;
  name: string;
  organisation: string | null;
  role: Role;
  onboarding_complete: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  countries: string[];
  admin1_filter: string[];
  severity_threshold: Severity;
  briefing_type: BriefingType;
  notification_channels: NotificationChannel[];
  theme: Theme;
  risk_tolerance: number;
  pause_cost: "minimal" | "moderate" | "severe";
  field_staff_per_district: number;
  created_at: string;
}

export interface Alert {
  id: string;
  geo_key: string;
  admin2: string;
  admin1: string | null;
  country: string;
  region: string | null;
  composite_types: number;
  composite_types_list: string[];
  baseline_multiplier: number | null;
  surprise_score: number | null;
  is_novel: boolean;
  severity: Severity;
  empirical_probability: number | null;
  spillover_districts: SpilloverDistrict[];
  detected_week: string;
  detected_at: string;
  expires_at: string | null;
  status: AlertStatus;
  function_tag: FunctionTag | null;
  pipeline_run_id: string | null;
  created_at: string;
}

export interface SpilloverDistrict {
  admin2: string;
  country: string;
  transport_cost: number;
}

export interface AlertResponse {
  id: string;
  alert_id: string;
  responded_by: string;
  response_type: ResponseType;
  actions_taken: string[];
  first_action_at: string | null;
  response_complete_at: string | null;
  beneficiary_impact: number;
  violence_outcome: "materialised" | "did_not_materialise" | "too_early" | "undetermined" | null;
  outcome_contamination: "clean" | "intervention_present" | "undetermined" | null;
  notes: string | null;
  submitted_offline: boolean;
  offline_queued_at: string | null;
  created_at: string;
}

export interface SentinelObservation {
  id: string;
  country: string;
  admin2: string;
  admin1: string | null;
  observation_type: ObservationType;
  source_channel: "ussd" | "sms" | "dashboard" | null;
  observed_at: string;
  created_at: string;
}

export interface ProgrammePresence {
  id: string;
  country: string;
  admin2: string;
  admin1: string | null;
  grantee_name: string;
  programme_type: string | null;
  beneficiary_count: number | null;
  status: string;
}

export interface AlertOutcome {
  violence_outcome: "materialised" | "did_not_materialise" | "too_early" | "undetermined";
  outcome_contamination: "clean" | "intervention_present" | "undetermined";
  beneficiary_impact: number;
}

export interface AlertEscalation {
  id: string;
  alert_id: string;
  escalated_by: string;
  reason: string;
  priority: EscalationPriority;
  notified_channels: NotificationChannel[];
  created_at: string;
}

export interface PipelineRun {
  id: string;
  run_type: "weekly" | "quarterly" | "manual";
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  events_ingested: number;
  composite_weeks_detected: number;
  alerts_generated: number;
  alerts_by_severity: Record<Severity, number>;
  notifications_dispatched: Record<NotificationChannel, number>;
  notifications_failed: Record<NotificationChannel, number>;
  data_freshness_days: number;
  errors: string[];
  warnings: string[];
  created_at: string;
}

export interface TrafficLight {
  color: TrafficLightColor;
  note: string;
}
