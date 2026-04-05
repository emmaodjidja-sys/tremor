import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { signIn, verifyMFA, fetchUserProfile, fetchUserPreferences } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import type { User, UserPreferences, Alert } from "@/lib/types";

const DEMO_USER: User = {
  id: "demo-user-001",
  email: "demo@tremor.tools",
  name: "Demo User",
  organisation: "TREMOR Demo",
  role: "programme_manager",
  onboarding_complete: true,
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const DEMO_PREFS: UserPreferences = {
  user_id: "demo-user-001",
  countries: ["Burkina Faso", "Mali", "Niger", "Nigeria", "Cameroon", "Chad"],
  admin1_filter: [],
  severity_threshold: "elevated",
  briefing_type: "programme",
  notification_channels: ["email"],
  theme: "dark",
  risk_tolerance: 0.05,
  pause_cost: "moderate",
  field_staff_per_district: 5,
  created_at: "2026-01-01T00:00:00Z",
};

const DEMO_ALERTS: Alert[] = [
  {
    id: "alert-001",
    geo_key: "BF-Sahel-Soum",
    admin2: "Soum",
    admin1: "Sahel",
    country: "Burkina Faso",
    region: "Central Sahel",
    composite_types: 5,
    composite_types_list: ["Armed clash", "Attack", "Remote explosive/landmine/IED", "Abduction/forced disappearance", "Looting/property destruction"],
    baseline_multiplier: 4.2,
    surprise_score: 0.87,
    is_novel: true,
    severity: "critical",
    empirical_probability: 0.018,
    spillover_districts: [
      { admin2: "Oudalan", country: "Burkina Faso", transport_cost: 0.12 },
      { admin2: "Seno", country: "Burkina Faso", transport_cost: 0.18 },
    ],
    detected_week: "2026-W14",
    detected_at: "2026-04-01T00:00:00Z",
    expires_at: "2026-04-15T00:00:00Z",
    status: "active",
    function_tag: "CONCURRENT",
    pipeline_run_id: null,
    created_at: "2026-04-01T00:00:00Z",
  },
  {
    id: "alert-002",
    geo_key: "ML-Mopti-Bandiagara",
    admin2: "Bandiagara",
    admin1: "Mopti",
    country: "Mali",
    region: "Central Sahel",
    composite_types: 4,
    composite_types_list: ["Armed clash", "Attack", "Shelling/artillery/missile attack", "Remote explosive/landmine/IED"],
    baseline_multiplier: 3.1,
    surprise_score: 0.72,
    is_novel: false,
    severity: "high",
    empirical_probability: 0.009,
    spillover_districts: [
      { admin2: "Douentza", country: "Mali", transport_cost: 0.15 },
    ],
    detected_week: "2026-W14",
    detected_at: "2026-03-31T00:00:00Z",
    expires_at: "2026-04-14T00:00:00Z",
    status: "active",
    function_tag: "STRATEGIC",
    pipeline_run_id: null,
    created_at: "2026-03-31T00:00:00Z",
  },
  {
    id: "alert-003",
    geo_key: "NE-Tillaberi-Tera",
    admin2: "Tera",
    admin1: "Tillaberi",
    country: "Niger",
    region: "Central Sahel",
    composite_types: 3,
    composite_types_list: ["Armed clash", "Attack", "Abduction/forced disappearance"],
    baseline_multiplier: 2.4,
    surprise_score: 0.55,
    is_novel: false,
    severity: "elevated",
    empirical_probability: 0.004,
    spillover_districts: [],
    detected_week: "2026-W13",
    detected_at: "2026-03-28T00:00:00Z",
    expires_at: "2026-04-11T00:00:00Z",
    status: "active",
    function_tag: "PROSPECTIVE",
    pipeline_run_id: null,
    created_at: "2026-03-28T00:00:00Z",
  },
  {
    id: "alert-004",
    geo_key: "NG-Borno-Maiduguri",
    admin2: "Maiduguri",
    admin1: "Borno",
    country: "Nigeria",
    region: "Lake Chad Basin",
    composite_types: 4,
    composite_types_list: ["Suicide bomb", "Armed clash", "Attack", "Remote explosive/landmine/IED"],
    baseline_multiplier: 3.8,
    surprise_score: 0.63,
    is_novel: false,
    severity: "high",
    empirical_probability: 0.012,
    spillover_districts: [
      { admin2: "Jere", country: "Nigeria", transport_cost: 0.08 },
      { admin2: "Konduga", country: "Nigeria", transport_cost: 0.14 },
    ],
    detected_week: "2026-W14",
    detected_at: "2026-04-02T00:00:00Z",
    expires_at: "2026-04-16T00:00:00Z",
    status: "active",
    function_tag: "CONCURRENT",
    pipeline_run_id: null,
    created_at: "2026-04-02T00:00:00Z",
  },
  {
    id: "alert-005",
    geo_key: "CM-Far North-Logone",
    admin2: "Logone-et-Chari",
    admin1: "Far North",
    country: "Cameroon",
    region: "Lake Chad Basin",
    composite_types: 2,
    composite_types_list: ["Armed clash", "Attack"],
    baseline_multiplier: 1.8,
    surprise_score: 0.31,
    is_novel: false,
    severity: "watch",
    empirical_probability: null,
    spillover_districts: [],
    detected_week: "2026-W13",
    detected_at: "2026-03-27T00:00:00Z",
    expires_at: "2026-04-10T00:00:00Z",
    status: "active",
    function_tag: "PROSPECTIVE",
    pipeline_run_id: null,
    created_at: "2026-03-27T00:00:00Z",
  },
];

export function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setUser, setPreferences } = useUserStore();
  const { setAlerts } = useAlertStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await signIn(email, password);

      // Check if MFA is required
      const factors = result.session?.user?.factors;
      if (factors && factors.length > 0) {
        const totpFactor = factors.find(
          (f) => f.factor_type === "totp" && f.status === "verified"
        );
        if (totpFactor) {
          setMfaFactorId(totpFactor.id);
          setLoading(false);
          return;
        }
      }

      // No MFA — load profile
      if (result.session) {
        await loadProfile(result.session.user.id);
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError(t("login.error_invalid"));
    } finally {
      setLoading(false);
    }
  }

  async function handleMFA(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await verifyMFA(mfaFactorId!, mfaCode);
      const { data } = await (await import("@/lib/supabase")).supabase.auth.getSession();
      if (data.session) {
        await loadProfile(data.session.user.id);
      }
    } catch {
      setError(t("login.error_mfa"));
    } finally {
      setLoading(false);
    }
  }

  async function loadProfile(authId: string) {
    let user = await fetchUserProfile(authId);
    if (!user) {
      // RLS may block the read — use a fallback user from auth session
      const { data: { session } } = await (await import("@/lib/supabase")).supabase.auth.getSession();
      if (session) {
        user = {
          id: session.user.id,
          email: session.user.email || "",
          name: session.user.email?.split("@")[0] || "User",
          organisation: null,
          role: "programme_manager",
          onboarding_complete: false,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }
    }
    if (!user || !user.is_active) {
      setError(t("login.error_inactive"));
      return;
    }
    const prefs = await fetchUserPreferences(user.id);
    setUser(user);
    setPreferences(prefs);
  }

  // MFA step
  if (mfaFactorId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--tremor-bg)] px-4">
        <form
          onSubmit={handleMFA}
          className="w-full max-w-sm space-y-6 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel p-8"
        >
          <div>
            <h1 className="font-serif text-xl text-[var(--tremor-text)]">
              {t("login.mfa_title")}
            </h1>
            <p className="mt-2 text-xs text-[var(--tremor-text-muted)]">
              {t("login.mfa_prompt")}
            </p>
          </div>

          {error && (
            <p className="text-xs text-severity-critical">{error}</p>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--tremor-text-muted)] mb-1">
              {t("login.mfa_code")}
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--tremor-bg-alt)] border border-[var(--tremor-border)] rounded-panel text-sm font-mono text-[var(--tremor-text)] tracking-widest text-center focus:outline-none focus:border-tremor-warm"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={loading || mfaCode.length !== 6}
            className="w-full py-2 text-sm font-medium bg-tremor-warm text-white rounded-panel disabled:opacity-50 transition-opacity duration-150"
          >
            {loading ? t("common.loading") : t("login.mfa_submit")}
          </button>
        </form>
      </div>
    );
  }

  // Login step
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--tremor-bg)] px-4">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 border border-tremor-warm/30 bg-tremor-warm/5 flex items-center justify-center">
              <span className="text-tremor-warm font-mono text-xs font-medium">T</span>
            </div>
          </div>
          <h1 className="text-[11px] font-mono tracking-[0.3em] text-[var(--tremor-text)] uppercase">
            TREMOR
          </h1>
          <p className="mt-1 text-[10px] text-[var(--tremor-text-muted)] tracking-wide">
            Threat Recognition & Early Monitoring
          </p>
        </div>

        <form onSubmit={handleSignIn} className="space-y-5">
          {error && (
            <div className="px-3 py-2 border border-severity-critical/20 bg-severity-critical/5">
              <p className="text-[11px] text-severity-critical">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase mb-1.5">
              {t("login.email")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-transparent border border-[var(--tremor-border)] text-[13px] text-[var(--tremor-text)] focus:outline-none focus:border-tremor-warm/50 transition-colors duration-150"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase mb-1.5">
              {t("login.password")}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-transparent border border-[var(--tremor-border)] text-[13px] text-[var(--tremor-text)] focus:outline-none focus:border-tremor-warm/50 transition-colors duration-150"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-[11px] font-mono tracking-wider uppercase bg-tremor-warm text-white disabled:opacity-50 transition-opacity duration-150"
          >
            {loading ? t("common.loading") : t("login.submit")}
          </button>

          <div className="pt-3 border-t border-[var(--tremor-border)]">
            <button
              type="button"
              onClick={() => {
                setUser(DEMO_USER);
                setPreferences(DEMO_PREFS);
                setAlerts(DEMO_ALERTS);
                navigate("/", { replace: true });
              }}
              className="w-full py-2 text-[10px] font-mono tracking-wider uppercase text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
            >
              Enter demo mode
            </button>
          </div>
        </form>

        <p className="mt-10 text-center text-[9px] text-[var(--tremor-text-muted)]">
          Authorized personnel only. All sessions are logged.
        </p>
      </div>
    </div>
  );
}
