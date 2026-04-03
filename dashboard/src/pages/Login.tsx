import { useState } from "react";
import { useTranslation } from "react-i18next";
import { signIn, verifyMFA, fetchUserProfile, fetchUserPreferences } from "@/lib/auth";
import { useUserStore } from "@/stores/userStore";

export function Login() {
  const { t } = useTranslation();
  const { setUser, setPreferences } = useUserStore();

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
      if (
        result.session &&
        result.session.user.factors &&
        result.session.user.factors.length > 0
      ) {
        const totpFactor = result.session.user.factors.find(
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
    } catch {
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
    const user = await fetchUserProfile(authId);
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
      <form
        onSubmit={handleSignIn}
        className="w-full max-w-sm space-y-6 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel p-8"
      >
        <div>
          <h1 className="font-serif text-xl text-[var(--tremor-text)]">
            {t("login.title")}
          </h1>
          <p className="mt-1 text-xs text-[var(--tremor-text-muted)]">
            {t("app.tagline")}
          </p>
        </div>

        {error && (
          <p className="text-xs text-severity-critical">{error}</p>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--tremor-text-muted)] mb-1">
              {t("login.email")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 bg-[var(--tremor-bg-alt)] border border-[var(--tremor-border)] rounded-panel text-sm text-[var(--tremor-text)] focus:outline-none focus:border-tremor-warm"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--tremor-text-muted)] mb-1">
              {t("login.password")}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 bg-[var(--tremor-bg-alt)] border border-[var(--tremor-border)] rounded-panel text-sm text-[var(--tremor-text)] focus:outline-none focus:border-tremor-warm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 text-sm font-medium bg-tremor-warm text-white rounded-panel disabled:opacity-50 transition-opacity duration-150"
        >
          {loading ? t("common.loading") : t("login.submit")}
        </button>
      </form>
    </div>
  );
}
