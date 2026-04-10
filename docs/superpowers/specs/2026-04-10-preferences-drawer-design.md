# TREMOR Preferences Drawer — Design Spec

## Pattern

Slide-out drawer from right edge, triggered by operator name in navbar.
Dashboard stays visible (dimmed) underneath. HUD-tactical aesthetic.

**Onboarding integration:** New users (`onboarding_complete = false`) see the
drawer automatically on first dashboard load. After that, accessible from
Navbar operator name click.

## Visible Controls (always shown)

1. **Country Scope** — multi-select chips. Available countries:
   Burkina Faso, Mali, Niger, Nigeria, Cameroon, Chad, Togo.
   Toggling a country on/off adds/removes it from `user_preferences.countries`.

2. **Severity Threshold** — 4-level segmented toggle:
   WATCH | ELEVATED | HIGH | CRITICAL.
   Maps to `user_preferences.severity_threshold`.

3. **Briefing Type** — 3-option select:
   PROGRAMME | SECURITY | EXECUTIVE.
   Maps to `user_preferences.briefing_type`.

## Advanced Parameters (collapsed by default)

4. **Risk Tolerance** — slider, range 0.01–0.20, step 0.01.
   Default 0.05 (CONSERVATIVE). Label shows value + descriptor
   (≤0.05 CONSERVATIVE, ≤0.10 MODERATE, >0.10 PERMISSIVE).
   Maps to `user_preferences.risk_tolerance`.

5. **Pause Cost** — 3-option select: MINIMAL | MODERATE | SEVERE.
   Backend-only metadata; does not affect dashboard rendering.
   Maps to `user_preferences.pause_cost`.

## Omitted from UI (stored as defaults)

- `field_staff_per_district` — default 5
- `notification_channels` — default `['email']`
- `admin1_filter` — default `[]`

## Behaviour

- Drawer width: 400px (desktop), full-width (mobile <1024px)
- Backdrop: semi-transparent overlay dims dashboard, click to dismiss
- CANCEL: closes drawer, discards changes
- APPLY: persists to Supabase `user_preferences` table, updates Zustand
  store, re-triggers `useAlerts` fetch with new country filter, closes drawer
- On first login (`onboarding_complete = false`): drawer opens automatically.
  After APPLY, sets `onboarding_complete = true` on the user record.
- Theme toggle already exists in Navbar; not duplicated in drawer.

## Files to create/modify

- `src/components/PreferencesDrawer.tsx` — new component
- `src/lib/auth.ts` — add `updateUserPreferences()` and
  `completeOnboarding()` functions
- `src/components/Navbar.tsx` — add click handler on operator name
- `src/pages/Dashboard.tsx` — add drawer state, onboarding auto-open
- `src/stores/userStore.ts` — no changes needed (setPreferences already exists)

## Demo narrative

Login → drawer auto-opens → operator selects countries → sets threshold →
APPLY → dashboard populates with filtered alerts → map flies to region.
"Watch the dashboard come alive as the operator configures their scope."
