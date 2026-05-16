import { supabase } from "./supabase";
import type { User, UserPreferences, ResponseType, ProgrammePresence, EscalationPriority, NotificationChannel } from "./types";

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function verifyMFA(factorId: string, code: string) {
  const { data, error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function fetchUserProfile(authId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", authId)
    .single();
  if (error) return null;
  return data;
}

export async function fetchUserPreferences(userId: string): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", userId)
    .single();
  if (error) return null;
  return data;
}

export async function updateUserPreferences(
  userId: string,
  prefs: Partial<UserPreferences>,
): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from("user_preferences")
    .upsert({ user_id: userId, ...prefs }, { onConflict: "user_id" })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function submitAlertResponse(
  alertId: string,
  userId: string,
  response: {
    response_type: ResponseType;
    actions_taken: string[];
    notes: string | null;
  },
): Promise<void> {
  const { error: responseError } = await supabase
    .from("alert_responses")
    .insert({
      alert_id: alertId,
      responded_by: userId,
      response_type: response.response_type,
      actions_taken: response.actions_taken,
      notes: response.notes,
      first_action_at: new Date().toISOString(),
    });
  if (responseError) throw responseError;

  const { error: statusError } = await supabase
    .from("alerts")
    .update({ status: "responded" })
    .eq("id", alertId);
  if (statusError) throw statusError;
}

export async function completeOnboarding(userId: string): Promise<void> {
  const { error } = await supabase
    .from("users")
    .update({ onboarding_complete: true })
    .eq("id", userId);
  if (error) throw error;
}

export async function updateAlertOutcome(
  responseId: string,
  outcome: {
    violence_outcome: string;
    outcome_contamination: string;
    beneficiary_impact: number;
  },
): Promise<void> {
  const { error } = await supabase
    .from("alert_responses")
    .update({
      violence_outcome: outcome.violence_outcome,
      outcome_contamination: outcome.outcome_contamination,
      beneficiary_impact: outcome.beneficiary_impact,
      response_complete_at: new Date().toISOString(),
    })
    .eq("id", responseId);
  if (error) throw error;
}

export async function fetchProgrammePresence(
  country: string,
  admin2: string,
): Promise<ProgrammePresence[]> {
  const { data, error } = await supabase
    .from("programme_presence")
    .select("*")
    .eq("country", country)
    .eq("admin2", admin2)
    .eq("status", "active");
  if (error) return [];
  return data as ProgrammePresence[];
}

export interface EscalationResult {
  escalation_id: string;
  notified_channels: NotificationChannel[];
}

export async function submitAlertEscalation(
  alertId: string,
  payload: { reason: string; priority: EscalationPriority },
): Promise<EscalationResult> {
  const { data, error } = await supabase.functions.invoke("escalate-alert", {
    body: { alert_id: alertId, ...payload },
  });
  if (error) throw error;
  return data as EscalationResult;
}
