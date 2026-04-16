# Decision Layer Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the TREMOR accountability loop by adding outcome tracking, programme exposure, error handling, visual hierarchy, and time-urgency signals -- making the L3 decision layer conference-ready.

**Architecture:** 8 tasks executed sequentially. Each task produces a self-contained commit. Tasks are ordered by dependency: color tokens first (everything depends on them), then data layer (types, auth, stores), then components (building on the data layer), then visual polish.

**Tech Stack:** React 18, TypeScript, Zustand, Supabase, Tailwind CSS, i18next, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-04-16-decision-layer-upgrade-design.md`

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `tailwind.config.ts` | Modify | Widen elevated color, add responded color |
| `src/lib/types.ts` | Modify | Add `ProgrammePresence` interface, `AlertOutcome` type |
| `src/lib/auth.ts` | Modify | Add `updateAlertOutcome()`, `fetchProgrammePresence()` |
| `src/stores/alertStore.ts` | Modify | Add outcome tracking, expiry sorting, response merge |
| `src/hooks/useAlerts.ts` | Modify | Fetch response status from DB, merge into alerts |
| `src/hooks/useProgrammePresence.ts` | Create | Hook to fetch programme presence for a district |
| `src/components/OutcomeForm.tsx` | Create | Outcome tracking form (violence_outcome, contamination, beneficiary_impact) |
| `src/components/ProgrammeExposure.tsx` | Create | Programme presence panel for Dossier |
| `src/components/ResponseForm.tsx` | Modify | Prominence, error states, confirmation, form semantics |
| `src/components/Dossier.tsx` | Modify | Integrate OutcomeForm, ProgrammeExposure, typography, expiry, baseline label |
| `src/components/AlertCard.tsx` | Modify | Expiry countdown, typography, responded color |
| `src/components/PreferencesDrawer.tsx` | Modify | Error state |
| `src/components/PipelineHealth.tsx` | Modify | Error state |
| `src/components/DistrictMap.tsx` | Modify | Updated SEVERITY_FILL color |
| `src/components/PreferencesDrawer.tsx` | Modify | Updated SEVERITY_COLORS color |
| `src/styles/tokens.css` | Modify | prefers-reduced-motion for marquee |
| `src/pages/Login.tsx` | Modify | Demo data for programme presence |
| `src/i18n/en.json` | Modify | New keys for outcome, programme exposure, errors, expiry |
| `src/i18n/fr.json` | Modify | French translations for all new keys |

---

## Task 1: Color Tokens & Reduced Motion

**Files:**
- Modify: `dashboard/tailwind.config.ts`
- Modify: `dashboard/src/components/DistrictMap.tsx:9-14`
- Modify: `dashboard/src/components/PreferencesDrawer.tsx:31-36`
- Modify: `dashboard/src/styles/tokens.css:42-45`

- [ ] **Step 1: Update tailwind color tokens**

In `dashboard/tailwind.config.ts`, change the `alert` colors block:

```ts
alert: {
  critical: "#ff2a2a",
  "critical-bg": "rgba(255, 42, 42, 0.1)",
  high: "#f59e0b",
  "high-bg": "rgba(245, 158, 11, 0.1)",
  elevated: "#facc15",
  "elevated-bg": "rgba(250, 204, 21, 0.1)",
  safe: "#10b981",
  responded: "#06b6d4",
  watch: "#6b7280",
},
```

Changes: `elevated` from `#eab308` to `#facc15` (brighter yellow, clearly distinct from amber on projectors). Added `responded: "#06b6d4"` (cyan -- semantic separation from system-health green).

- [ ] **Step 2: Update DistrictMap SEVERITY_FILL**

In `dashboard/src/components/DistrictMap.tsx`, change the `SEVERITY_FILL` constant:

```ts
const SEVERITY_FILL: Record<string, string> = {
  critical: "#ff2a2a",
  high: "#f59e0b",
  elevated: "#facc15",
  watch: "#6b7280",
};
```

- [ ] **Step 3: Update PreferencesDrawer SEVERITY_COLORS**

In `dashboard/src/components/PreferencesDrawer.tsx`, change the `SEVERITY_COLORS` constant:

```ts
const SEVERITY_COLORS: Record<Severity, string> = {
  watch: "#6b7280",
  elevated: "#facc15",
  high: "#f59e0b",
  critical: "#ff2a2a",
};
```

- [ ] **Step 4: Add prefers-reduced-motion to tokens.css**

In `dashboard/src/styles/tokens.css`, wrap the marquee keyframe and add a reduced-motion override:

```css
@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 5: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 6: Commit**

```bash
git add dashboard/tailwind.config.ts dashboard/src/components/DistrictMap.tsx dashboard/src/components/PreferencesDrawer.tsx dashboard/src/styles/tokens.css
git commit -m "fix(dashboard): widen elevated/high color gap, add responded color, prefers-reduced-motion"
```

---

## Task 2: Types & Auth Layer

**Files:**
- Modify: `dashboard/src/lib/types.ts`
- Modify: `dashboard/src/lib/auth.ts`

- [ ] **Step 1: Add ProgrammePresence interface and AlertOutcome type to types.ts**

Add after the `SentinelObservation` interface in `dashboard/src/lib/types.ts`:

```ts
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
```

- [ ] **Step 2: Add updateAlertOutcome and fetchProgrammePresence to auth.ts**

Add at the end of `dashboard/src/lib/auth.ts`:

```ts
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
```

Also add the import at the top of auth.ts:

```ts
import type { User, UserPreferences, ResponseType, ProgrammePresence } from "./types";
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/lib/types.ts dashboard/src/lib/auth.ts
git commit -m "feat(dashboard): add ProgrammePresence type, updateAlertOutcome and fetchProgrammePresence functions"
```

---

## Task 3: Alert Store & Response Persistence

**Files:**
- Modify: `dashboard/src/stores/alertStore.ts`
- Modify: `dashboard/src/hooks/useAlerts.ts`

- [ ] **Step 1: Expand alertStore with outcome tracking and expiry-aware sorting**

Replace the entire contents of `dashboard/src/stores/alertStore.ts`:

```ts
import { create } from "zustand";
import type { Alert, AlertStatus } from "@/lib/types";

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  elevated: 2,
  watch: 3,
};

interface AlertState {
  alerts: Alert[];
  selectedAlertId: string | null;
  responseMap: Map<string, { responseId: string; response_type: string; created_at: string }>;
  outcomeMap: Map<string, { violence_outcome: string | null; response_complete_at: string | null }>;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  selectAlert: (id: string | null) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  setResponseData: (alertId: string, data: { responseId: string; response_type: string; created_at: string }) => void;
  setOutcomeData: (alertId: string, data: { violence_outcome: string | null; response_complete_at: string | null }) => void;
  sortedAlerts: () => Alert[];
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  selectedAlertId: null,
  responseMap: new Map(),
  outcomeMap: new Map(),
  setAlerts: (alerts) => set({ alerts }),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((a) => a.id !== alert.id)],
    })),
  selectAlert: (id) => set({ selectedAlertId: id }),
  updateAlertStatus: (id, status) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, status } : a,
      ),
    })),
  setResponseData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.responseMap);
      next.set(alertId, data);
      return { responseMap: next };
    }),
  setOutcomeData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.outcomeMap);
      next.set(alertId, data);
      return { outcomeMap: next };
    }),
  sortedAlerts: () => {
    const { alerts } = get();
    const now = Date.now();
    return [...alerts]
      .filter((a) => a.status === "active" || a.status === "responded")
      .sort((a, b) => {
        // Active alerts first, responded at bottom
        if (a.status !== b.status) {
          return a.status === "active" ? -1 : 1;
        }
        // Within active: expired alerts at bottom
        const aExpired = a.expires_at && new Date(a.expires_at).getTime() < now;
        const bExpired = b.expires_at && new Date(b.expires_at).getTime() < now;
        if (aExpired !== bExpired) {
          return aExpired ? 1 : -1;
        }
        // Then by severity
        return (
          (SEVERITY_ORDER[a.severity] ?? 99) -
          (SEVERITY_ORDER[b.severity] ?? 99)
        );
      });
  },
}));
```

- [ ] **Step 2: Update useAlerts to fetch response status for non-demo mode**

In `dashboard/src/hooks/useAlerts.ts`, after the main `fetchAlerts` call, add response status fetching. Replace the `fetchAlerts` function inside the useEffect (the non-demo branch):

```ts
const fetchAlerts = async () => {
  let query = supabase
    .from("alerts")
    .select("*")
    .in("status", ["active", "responded"])
    .order("created_at", { ascending: false });

  if (preferences?.countries?.length) {
    query = query.in("country", preferences.countries);
  }

  const { data } = await query;
  if (data) {
    const filtered = (data as Alert[]).filter((a) =>
      meetsThreshold(a, threshold),
    );
    setAlerts(filtered);

    // Fetch response data for responded alerts
    const respondedIds = filtered.filter((a) => a.status === "responded").map((a) => a.id);
    if (respondedIds.length > 0) {
      const { data: responses } = await supabase
        .from("alert_responses")
        .select("id, alert_id, response_type, violence_outcome, response_complete_at, created_at")
        .in("alert_id", respondedIds);
      if (responses) {
        for (const r of responses) {
          setResponseData(r.alert_id, {
            responseId: r.id,
            response_type: r.response_type,
            created_at: r.created_at,
          });
          setOutcomeData(r.alert_id, {
            violence_outcome: r.violence_outcome,
            response_complete_at: r.response_complete_at,
          });
        }
      }
    }
  }
};
```

Also update the destructured imports from `useAlertStore` at the top of `useAlerts`:

```ts
const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts, setResponseData, setOutcomeData } = useAlertStore();
```

And update the fetch query to also include responded alerts (change `.eq("status", "active")` to `.in("status", ["active", "responded"])`).

And add `setResponseData, setOutcomeData` to the useEffect dependency array.

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/stores/alertStore.ts dashboard/src/hooks/useAlerts.ts
git commit -m "feat(dashboard): response persistence, outcome tracking in store, expiry-aware sort"
```

---

## Task 4: i18n Keys (EN + FR)

**Files:**
- Modify: `dashboard/src/i18n/en.json`
- Modify: `dashboard/src/i18n/fr.json`

- [ ] **Step 1: Add new English keys to en.json**

Add the following new sections/keys. Add `"outcome"` section after `"response"`. Add `"programme"` section after `"outcome"`. Add `"errors"` section after `"common"`. Add `"expiry"` keys inside `"alert_card"`.

New keys to add to `en.json`:

```json
"outcome": {
  "title": "Record Outcome",
  "violence_outcome_label": "Violence Outcome",
  "materialised": "Materialised",
  "did_not_materialise": "Did Not Materialise",
  "too_early": "Too Early to Assess",
  "undetermined": "Undetermined",
  "contamination_label": "Outcome Contamination",
  "clean": "Clean",
  "intervention_present": "Intervention Present",
  "contamination_undetermined": "Undetermined",
  "beneficiary_label": "Estimated Beneficiaries Affected",
  "submit": "Record Outcome",
  "submitted": "Outcome Recorded",
  "outcome_summary": "{{outcome}} — {{impact}} beneficiaries — {{date}}"
},
"programme": {
  "title": "Programme Exposure",
  "total_beneficiaries": "Total Beneficiaries at Risk",
  "no_presence": "No registered programme presence",
  "count": "{{count}} active programmes"
},
"errors": {
  "response_failed": "Response could not be saved. Check your connection and try again.",
  "preferences_failed": "Preferences could not be saved. Check your connection and try again.",
  "outcome_failed": "Outcome could not be saved. Check your connection and try again.",
  "pipeline_unknown": "Pipeline Unknown"
}
```

Also add to `"alert_card"`:

```json
"expires_in": "{{days}}d left",
"expired": "EXPIRED"
```

Also add to `"response"`:

```json
"confirm_title": "Confirm Response",
"confirm_body": "Record {{type}} for {{district}}, {{country}}?",
"confirm_yes": "Confirm",
"confirm_cancel": "Cancel"
```

Also add to `"dossier"`:

```json
"baseline_reference": "vs. district 52-week average"
```

- [ ] **Step 2: Add corresponding French keys to fr.json**

Add the same structure to `fr.json`:

```json
"outcome": {
  "title": "Enregistrer le résultat",
  "violence_outcome_label": "Issue de la violence",
  "materialised": "Matérialisée",
  "did_not_materialise": "Ne s'est pas matérialisée",
  "too_early": "Trop tôt pour évaluer",
  "undetermined": "Indéterminé",
  "contamination_label": "Contamination du résultat",
  "clean": "Propre",
  "intervention_present": "Intervention présente",
  "contamination_undetermined": "Indéterminé",
  "beneficiary_label": "Bénéficiaires affectés estimés",
  "submit": "Enregistrer le résultat",
  "submitted": "Résultat enregistré",
  "outcome_summary": "{{outcome}} — {{impact}} bénéficiaires — {{date}}"
},
"programme": {
  "title": "Exposition programme",
  "total_beneficiaries": "Total bénéficiaires à risque",
  "no_presence": "Aucune présence programme enregistrée",
  "count": "{{count}} programmes actifs"
},
"errors": {
  "response_failed": "La réponse n'a pas pu être enregistrée. Vérifiez votre connexion.",
  "preferences_failed": "Les préférences n'ont pas pu être enregistrées. Vérifiez votre connexion.",
  "outcome_failed": "Le résultat n'a pas pu être enregistré. Vérifiez votre connexion.",
  "pipeline_unknown": "Pipeline inconnu"
}
```

Also add to `"alert_card"`:

```json
"expires_in": "{{days}}j restants",
"expired": "EXPIRÉ"
```

Also add to `"response"`:

```json
"confirm_title": "Confirmer la réponse",
"confirm_body": "Enregistrer {{type}} pour {{district}}, {{country}} ?",
"confirm_yes": "Confirmer",
"confirm_cancel": "Annuler"
```

Also add to `"dossier"`:

```json
"baseline_reference": "vs. moyenne district sur 52 semaines"
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/i18n/en.json dashboard/src/i18n/fr.json
git commit -m "feat(i18n): add outcome, programme exposure, error, expiry, and confirmation keys (EN+FR)"
```

---

## Task 5: Programme Exposure Components

**Files:**
- Create: `dashboard/src/hooks/useProgrammePresence.ts`
- Create: `dashboard/src/components/ProgrammeExposure.tsx`
- Modify: `dashboard/src/pages/Login.tsx`

- [ ] **Step 1: Create useProgrammePresence hook**

Create `dashboard/src/hooks/useProgrammePresence.ts`:

```ts
import { useState, useEffect } from "react";
import { useUserStore } from "@/stores/userStore";
import { fetchProgrammePresence } from "@/lib/auth";
import type { ProgrammePresence } from "@/lib/types";

const DEMO_PROGRAMMES: Record<string, ProgrammePresence[]> = {
  "BF-Sahel-Soum": [
    {
      id: "prog-001",
      country: "Burkina Faso",
      admin2: "Soum",
      admin1: "Sahel",
      grantee_name: "ACTED",
      programme_type: "Food Security",
      beneficiary_count: 12400,
      status: "active",
    },
    {
      id: "prog-002",
      country: "Burkina Faso",
      admin2: "Soum",
      admin1: "Sahel",
      grantee_name: "IRC",
      programme_type: "WASH",
      beneficiary_count: 8200,
      status: "active",
    },
  ],
  "ML-Mopti-Bandiagara": [
    {
      id: "prog-003",
      country: "Mali",
      admin2: "Bandiagara",
      admin1: "Mopti",
      grantee_name: "Save the Children",
      programme_type: "Education",
      beneficiary_count: 5600,
      status: "active",
    },
  ],
  "NG-Borno-Maiduguri": [
    {
      id: "prog-004",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "MSF",
      programme_type: "Health",
      beneficiary_count: 31000,
      status: "active",
    },
    {
      id: "prog-005",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "WFP",
      programme_type: "Food Security",
      beneficiary_count: 48500,
      status: "active",
    },
    {
      id: "prog-006",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "UNICEF",
      programme_type: "Child Protection",
      beneficiary_count: 14200,
      status: "active",
    },
  ],
};

export function useProgrammePresence(country: string, admin2: string, geoKey: string) {
  const { user } = useUserStore();
  const [programmes, setProgrammes] = useState<ProgrammePresence[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id === "demo-user-001") {
      setProgrammes(DEMO_PROGRAMMES[geoKey] ?? []);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchProgrammePresence(country, admin2)
      .then(setProgrammes)
      .finally(() => setLoading(false));
  }, [country, admin2, geoKey, user?.id]);

  const totalBeneficiaries = programmes.reduce(
    (sum, p) => sum + (p.beneficiary_count ?? 0),
    0,
  );

  return { programmes, totalBeneficiaries, loading };
}
```

- [ ] **Step 2: Create ProgrammeExposure component**

Create `dashboard/src/components/ProgrammeExposure.tsx`:

```tsx
import { useTranslation } from "react-i18next";
import { useProgrammePresence } from "@/hooks/useProgrammePresence";

interface Props {
  country: string;
  admin2: string;
  geoKey: string;
}

export function ProgrammeExposure({ country, admin2, geoKey }: Props) {
  const { t } = useTranslation();
  const { programmes, totalBeneficiaries, loading } = useProgrammePresence(country, admin2, geoKey);

  if (loading) {
    return (
      <div className="space-y-2">
        <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
          {t("programme.title")}
        </h3>
        <div className="h-16 bg-tactical-800 border border-white/5 rounded animate-pulse" />
      </div>
    );
  }

  if (programmes.length === 0) {
    return (
      <div className="space-y-2">
        <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
          {t("programme.title")}
        </h3>
        <p className="text-[10px] font-mono text-white/20">{t("programme.no_presence")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <i className="fas fa-users text-white/30 text-xs" />
          <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
            {t("programme.title")}
          </h3>
        </div>
        <span className="text-[9px] font-mono text-white/30">
          {t("programme.count", { count: programmes.length })}
        </span>
      </div>

      {/* Total beneficiaries — prominent */}
      <div className="bg-alert-critical-bg border border-alert-critical/20 rounded-lg p-3 flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-widest text-alert-critical/70">
          {t("programme.total_beneficiaries")}
        </span>
        <span className="text-2xl font-black font-mono text-alert-critical">
          {totalBeneficiaries.toLocaleString()}
        </span>
      </div>

      {/* Programme list */}
      <div className="space-y-1.5">
        {programmes.map((p) => (
          <div
            key={p.id}
            className="bg-tactical-800 border border-white/5 rounded p-2.5 flex items-center justify-between"
          >
            <div>
              <span className="text-[11px] font-medium text-white/80">{p.grantee_name}</span>
              {p.programme_type && (
                <span className="ml-2 text-[9px] font-mono uppercase tracking-wider text-white/30 border border-white/10 px-1.5 py-0.5">
                  {p.programme_type}
                </span>
              )}
            </div>
            <span className="text-sm font-black font-mono text-white/60">
              {p.beneficiary_count?.toLocaleString() ?? "--"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/hooks/useProgrammePresence.ts dashboard/src/components/ProgrammeExposure.tsx
git commit -m "feat(dashboard): programme exposure component with demo data for 3 districts"
```

---

## Task 6: Outcome Form Component

**Files:**
- Create: `dashboard/src/components/OutcomeForm.tsx`

- [ ] **Step 1: Create OutcomeForm component**

Create `dashboard/src/components/OutcomeForm.tsx`:

```tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { updateAlertOutcome } from "@/lib/auth";

interface Props {
  alertId: string;
  responseId: string | null;
}

const VIOLENCE_OUTCOMES = [
  "materialised",
  "did_not_materialise",
  "too_early",
  "undetermined",
] as const;

const CONTAMINATION_OPTIONS = [
  "clean",
  "intervention_present",
  "undetermined",
] as const;

export function OutcomeForm({ alertId, responseId }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { setOutcomeData, outcomeMap } = useAlertStore();

  const existing = outcomeMap.get(alertId);
  const alreadyRecorded = existing?.response_complete_at != null;

  const [violenceOutcome, setViolenceOutcome] = useState<typeof VIOLENCE_OUTCOMES[number]>("undetermined");
  const [contamination, setContamination] = useState<typeof CONTAMINATION_OPTIONS[number]>("undetermined");
  const [beneficiaryImpact, setBeneficiaryImpact] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (alreadyRecorded || submitted) {
    const outcomeLabel = existing?.violence_outcome
      ? t(`outcome.${existing.violence_outcome}`)
      : t(`outcome.${violenceOutcome}`);
    const date = existing?.response_complete_at
      ? new Date(existing.response_complete_at).toLocaleTimeString()
      : new Date().toLocaleTimeString();
    return (
      <div className="mt-3 pt-3 border-t border-alert-responded/20">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-alert-responded" />
          <span className="text-[10px] font-mono text-alert-responded uppercase tracking-widest">
            {t("outcome.submitted")}
          </span>
        </div>
        <p className="text-[10px] font-mono text-white/40">
          {outcomeLabel} — {beneficiaryImpact.toLocaleString()} {t("programme.total_beneficiaries").toLowerCase()} — {date}
        </p>
      </div>
    );
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);

    if (user?.id === "demo-user-001") {
      setOutcomeData(alertId, {
        violence_outcome: violenceOutcome,
        response_complete_at: new Date().toISOString(),
      });
      setSubmitted(true);
      setSaving(false);
      return;
    }

    if (!responseId) {
      setError(t("errors.outcome_failed"));
      setSaving(false);
      return;
    }

    try {
      await updateAlertOutcome(responseId, {
        violence_outcome: violenceOutcome,
        outcome_contamination: contamination,
        beneficiary_impact: beneficiaryImpact,
      });
      setOutcomeData(alertId, {
        violence_outcome: violenceOutcome,
        response_complete_at: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch {
      setError(t("errors.outcome_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 pt-3 border-t border-white/8 space-y-4">
      <h4 className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/40">
        {t("outcome.title")}
      </h4>

      {/* Violence Outcome */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.violence_outcome_label")}
        </label>
        <div className="grid grid-cols-2 gap-1">
          {VIOLENCE_OUTCOMES.map((vo) => (
            <button
              key={vo}
              type="button"
              onClick={() => setViolenceOutcome(vo)}
              className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                vo === violenceOutcome
                  ? "bg-white/20 border-white/60 text-white font-bold"
                  : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
              }`}
            >
              {t(`outcome.${vo}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Contamination */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.contamination_label")}
        </label>
        <div className="grid grid-cols-3 gap-1">
          {CONTAMINATION_OPTIONS.map((co) => (
            <button
              key={co}
              type="button"
              onClick={() => setContamination(co)}
              className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                co === contamination
                  ? "bg-white/20 border-white/60 text-white font-bold"
                  : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
              }`}
            >
              {t(`outcome.${co === "undetermined" ? "contamination_undetermined" : co}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Beneficiary Impact */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.beneficiary_label")}
        </label>
        <input
          type="number"
          min={0}
          value={beneficiaryImpact}
          onChange={(e) => setBeneficiaryImpact(Math.max(0, parseInt(e.target.value) || 0))}
          className="w-full bg-transparent border border-white/10 px-3 py-2 text-[11px] font-mono text-white/70 focus:border-white/30 focus:outline-none transition-colors"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
          <p className="text-[10px] font-mono text-alert-critical">{error}</p>
        </div>
      )}

      {/* Submit */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={saving}
        className="w-full py-2.5 text-[10px] font-mono uppercase tracking-widest bg-alert-responded/20 border border-alert-responded/40 text-alert-responded hover:bg-alert-responded/30 transition-colors disabled:opacity-40"
      >
        {saving ? t("common.loading") : t("outcome.submit")}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/components/OutcomeForm.tsx
git commit -m "feat(dashboard): outcome tracking form — closes DETECT/ALERT/RESPOND loop"
```

---

## Task 7: ResponseForm Upgrade

**Files:**
- Modify: `dashboard/src/components/ResponseForm.tsx`

- [ ] **Step 1: Rewrite ResponseForm with prominence, error states, confirmation, and form semantics**

Replace the entire contents of `dashboard/src/components/ResponseForm.tsx`:

```tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { submitAlertResponse } from "@/lib/auth";
import { OutcomeForm } from "@/components/OutcomeForm";
import type { Alert, ResponseType } from "@/lib/types";

const RESPONSE_TYPES: ResponseType[] = [
  "posture_adjustment",
  "programme_modification",
  "programme_pause",
  "no_action",
];

const RESPONSE_LABELS: Record<ResponseType, string> = {
  posture_adjustment: "Posture Adjustment",
  programme_modification: "Programme Modification",
  programme_pause: "Programme Pause",
  no_action: "No Action",
};

interface Props {
  alert: Alert;
  actions: string[];
}

interface SubmittedResponse {
  response_type: ResponseType;
  action_count: number;
  timestamp: string;
}

export function ResponseForm({ alert, actions }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { updateAlertStatus, setResponseData, responseMap } = useAlertStore();

  const [responseType, setResponseType] = useState<ResponseType>("posture_adjustment");
  const [checkedActions, setCheckedActions] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedResponse | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const existingResponse = responseMap.get(alert.id);

  // Already responded — show summary + outcome form
  if (alert.status === "responded" || submitted) {
    const sub = submitted ?? {
      response_type: (existingResponse?.response_type as ResponseType) ?? "no_action",
      action_count: checkedActions.size,
      timestamp: existingResponse?.created_at ?? new Date().toISOString(),
    };
    return (
      <div className="mt-4 pt-3 border-t border-alert-responded/20">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-alert-responded" />
          <span className="text-[10px] font-mono text-alert-responded uppercase tracking-widest">
            {t("response.submitted")}
          </span>
        </div>
        <p className="text-[10px] font-mono text-white/40">
          {RESPONSE_LABELS[sub.response_type]} — {sub.action_count} {t("response.actions_logged")} — {new Date(sub.timestamp).toLocaleTimeString()}
        </p>

        {/* Outcome tracking form */}
        <OutcomeForm
          alertId={alert.id}
          responseId={existingResponse?.responseId ?? null}
        />
      </div>
    );
  }

  function toggleAction(idx: number) {
    setCheckedActions((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function handleSubmit() {
    if (!user) return;
    setShowConfirm(false);
    setSaving(true);
    setError(null);

    const actionsTaken = actions.filter((_, i) => checkedActions.has(i));

    if (user.id === "demo-user-001") {
      updateAlertStatus(alert.id, "responded");
      setResponseData(alert.id, {
        responseId: `demo-response-${alert.id}`,
        response_type: responseType,
        created_at: new Date().toISOString(),
      });
      setSubmitted({
        response_type: responseType,
        action_count: actionsTaken.length,
        timestamp: new Date().toISOString(),
      });
      setSaving(false);
      return;
    }

    try {
      await submitAlertResponse(alert.id, user.id, {
        response_type: responseType,
        actions_taken: actionsTaken,
        notes: notes || null,
      });
      updateAlertStatus(alert.id, "responded");
      setSubmitted({
        response_type: responseType,
        action_count: actionsTaken.length,
        timestamp: new Date().toISOString(),
      });
    } catch {
      setError(t("errors.response_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-critical/30">
      {/* Confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowConfirm(false)} />
          <div className="relative z-10 hud-panel border border-white/10 p-6 max-w-sm w-full mx-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
              {t("response.confirm_title")}
            </h3>
            <p className="text-[12px] text-white/70 mb-6">
              {t("response.confirm_body", {
                type: RESPONSE_LABELS[responseType],
                district: alert.admin2,
                country: alert.country,
              })}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                {t("response.confirm_cancel")}
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors"
              >
                {t("response.confirm_yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section header — prominent */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-alert-critical rounded-full" />
        <h3 className="text-xs font-mono font-bold uppercase tracking-[0.15em] text-white/70">
          {t("response.title")}
        </h3>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setShowConfirm(true); }} className="space-y-4">
        {/* Response type */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.type_label")}
          </label>
          <div className="grid grid-cols-2 gap-1">
            {RESPONSE_TYPES.map((rt) => {
              const active = rt === responseType;
              return (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setResponseType(rt)}
                  className={`
                    py-2 text-[9px] font-mono uppercase tracking-wider
                    border transition-all duration-150
                    ${
                      active
                        ? "bg-white/20 border-white/60 text-white font-bold"
                        : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                    }
                  `}
                >
                  {RESPONSE_LABELS[rt]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions taken */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.actions_label")}
          </label>
          <div className="space-y-1.5">
            {actions.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleAction(i)}
                className={`
                  w-full text-left px-3 py-2 text-[10px] font-mono
                  border transition-all duration-150 flex items-start gap-2
                  ${
                    checkedActions.has(i)
                      ? "bg-alert-safe/10 border-alert-safe/30 text-white/80"
                      : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
                  }
                `}
              >
                <span className="mt-0.5 flex-shrink-0">
                  {checkedActions.has(i) ? "+" : "-"}
                </span>
                <span>{action}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.notes_label")}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("response.notes_placeholder")}
            className="w-full bg-transparent border border-white/10 px-3 py-2 text-[11px] font-mono text-white/70 placeholder:text-white/15 focus:border-white/30 focus:outline-none transition-colors"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
            <p className="text-[10px] font-mono text-alert-critical">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 text-[11px] font-mono font-bold uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors disabled:opacity-40"
        >
          {saving ? t("common.loading") : t("response.submit")}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/components/ResponseForm.tsx
git commit -m "feat(dashboard): ResponseForm prominence, error states, confirmation dialog, outcome integration"
```

---

## Task 8: Dossier, AlertCard, Error States & Final Integration

**Files:**
- Modify: `dashboard/src/components/Dossier.tsx`
- Modify: `dashboard/src/components/AlertCard.tsx`
- Modify: `dashboard/src/components/PreferencesDrawer.tsx`
- Modify: `dashboard/src/components/PipelineHealth.tsx`

- [ ] **Step 1: Update Dossier — integrate ProgrammeExposure, typography, baseline label, expiry**

Replace the entire contents of `dashboard/src/components/Dossier.tsx`:

```tsx
import { useTranslation } from "react-i18next";
import type { Alert, BriefingType } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { useUserStore } from "@/stores/userStore";
import { ResponseForm } from "@/components/ResponseForm";
import { ProgrammeExposure } from "@/components/ProgrammeExposure";

interface Props {
  alert: Alert;
}

function timeRemaining(expiresAt: string | null): { label: string; urgent: boolean; expired: boolean } {
  if (!expiresAt) return { label: "", urgent: false, expired: false };
  const now = Date.now();
  const exp = new Date(expiresAt).getTime();
  const daysLeft = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "EXPIRED", urgent: true, expired: true };
  if (daysLeft <= 3) return { label: `${daysLeft}d left`, urgent: true, expired: false };
  return { label: `${daysLeft}d left`, urgent: false, expired: false };
}

export function Dossier({ alert }: Props) {
  const { t } = useTranslation();
  const trafficLight = useTrafficLight(alert);
  const { preferences } = useUserStore();
  const briefingType: BriefingType = preferences?.briefing_type ?? "programme";

  const isCritical = alert.severity === "critical";
  const severityColor = isCritical ? "alert-critical" : "alert-elevated";

  const conditionLabel = trafficLight.color === "RED"
    ? t("dossier.condition_red")
    : trafficLight.color === "AMBER"
    ? t("dossier.condition_amber")
    : t("dossier.condition_green");

  const conditionColor = trafficLight.color === "RED"
    ? "text-alert-critical"
    : trafficLight.color === "AMBER"
    ? "text-alert-elevated"
    : "text-alert-safe";

  const dotGlow = trafficLight.color === "RED"
    ? "bg-alert-critical"
    : trafficLight.color === "AMBER"
    ? "bg-alert-elevated"
    : "bg-alert-safe";

  const expiry = timeRemaining(alert.expires_at);

  const detectedDate = new Date(alert.detected_at).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).toUpperCase();

  const functionTag = alert.function_tag || "CONCURRENT";
  const tagColor = functionTag === "STRATEGIC" ? "text-alert-critical" : functionTag === "CONCURRENT" ? "text-alert-elevated" : "text-alert-safe";

  const actionKey = `${functionTag}_${briefingType}`;
  const actionsMap: Record<string, string[]> = {
    STRATEGIC_programme: [t("dossier.action_strategic_1"), t("dossier.action_strategic_2"), t("dossier.action_strategic_3")],
    CONCURRENT_programme: [t("dossier.action_concurrent_1"), t("dossier.action_concurrent_2"), t("dossier.action_concurrent_3")],
    PROSPECTIVE_programme: [t("dossier.action_prospective_1"), t("dossier.action_prospective_2"), t("dossier.action_prospective_3")],
    STRATEGIC_security: [t("dossier.sec_strategic_1"), t("dossier.sec_strategic_2"), t("dossier.sec_strategic_3")],
    CONCURRENT_security: [t("dossier.sec_concurrent_1"), t("dossier.sec_concurrent_2"), t("dossier.sec_concurrent_3")],
    PROSPECTIVE_security: [t("dossier.sec_prospective_1"), t("dossier.sec_prospective_2"), t("dossier.sec_prospective_3")],
    STRATEGIC_executive: [t("dossier.exec_strategic_1"), t("dossier.exec_strategic_2"), t("dossier.exec_strategic_3")],
    CONCURRENT_executive: [t("dossier.exec_concurrent_1"), t("dossier.exec_concurrent_2"), t("dossier.exec_concurrent_3")],
    PROSPECTIVE_executive: [t("dossier.exec_prospective_1"), t("dossier.exec_prospective_2"), t("dossier.exec_prospective_3")],
  };
  const actions = actionsMap[actionKey] ?? actionsMap[`${functionTag}_programme`]!;

  const meaningsMap: Record<string, string> = {
    STRATEGIC_programme: t("dossier.meaning_strategic"),
    CONCURRENT_programme: t("dossier.meaning_concurrent"),
    PROSPECTIVE_programme: t("dossier.meaning_prospective"),
    STRATEGIC_security: t("dossier.sec_meaning_strategic"),
    CONCURRENT_security: t("dossier.sec_meaning_concurrent"),
    PROSPECTIVE_security: t("dossier.sec_meaning_prospective"),
    STRATEGIC_executive: t("dossier.exec_meaning_strategic"),
    CONCURRENT_executive: t("dossier.exec_meaning_concurrent"),
    PROSPECTIVE_executive: t("dossier.exec_meaning_prospective"),
  };
  const meaning = meaningsMap[actionKey] ?? meaningsMap[`${functionTag}_programme`]!;

  return (
    <aside className={`w-[400px] xl:w-[450px] hud-panel rounded-lg flex flex-col border border-white/5 ${expiry.expired ? "opacity-70" : ""}`}>
      {/* Header */}
      <div className="p-5 border-b border-white/8">
        <div className="flex justify-between items-end mb-2">
          <div>
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] mb-1">
              {t("dossier.target_dossier")}
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              {alert.admin2.toUpperCase()}{" "}
              <span className="text-white/30 font-light">
                {alert.admin1 ? alert.admin1.toUpperCase() : alert.country.toUpperCase()}
              </span>
            </h1>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono text-white/40">{detectedDate}</div>
            {expiry.label && (
              <div className={`text-[10px] font-mono font-bold ${expiry.expired ? "text-alert-critical" : expiry.urgent ? "text-alert-critical" : `text-${severityColor}`}`}>
                {expiry.label}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/8">
          <div className="flex items-center space-x-3 text-[9px] font-mono text-white/30">
            <span>{t("dossier.geo")} {alert.geo_key}</span>
          </div>
          <div className="flex items-center space-x-2 text-[9px] font-mono">
            <span className="text-alert-safe">
              <i className="fas fa-database mr-1" />
              {t("dossier.intel_fresh")} {Math.max(0, Math.floor((Date.now() - new Date(alert.detected_at).getTime()) / (1000 * 60 * 60)))}h
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Assessment panel */}
        <div
          className="rounded-lg p-4 relative overflow-hidden"
          style={{
            border: `1px solid ${trafficLight.color === "RED" ? "rgba(255,42,42,0.25)" : trafficLight.color === "AMBER" ? "rgba(250,204,21,0.25)" : "rgba(16,185,129,0.25)"}`,
            background: trafficLight.color === "RED" ? "rgba(255,42,42,0.06)" : trafficLight.color === "AMBER" ? "rgba(250,204,21,0.06)" : "rgba(16,185,129,0.06)",
          }}
        >
          <div className="absolute right-[-20px] top-[-20px] opacity-10">
            <i className="fas fa-triangle-exclamation text-[80px]" style={{ color: trafficLight.color === "RED" ? "#ff2a2a" : trafficLight.color === "AMBER" ? "#facc15" : "#10b981" }} />
          </div>
          <div className="relative z-10">
            <div className={`text-[10px] font-mono uppercase tracking-widest mb-2 ${conditionColor}`}>
              {t("dossier.system_assessment")}
            </div>
            <div className="flex items-center space-x-3 mb-2">
              <div className={`w-3 h-3 rounded-full ${dotGlow}`} />
              <h2 className={`text-2xl font-black tracking-widest uppercase ${conditionColor}`}>
                {conditionLabel}
              </h2>
            </div>
            <p className="text-[13px] font-sans text-white/70">
              {t(`alert_detail.${trafficLight.color.toLowerCase()}_note`)}
            </p>
          </div>
        </div>

        {/* Decision Brief */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <i className="fas fa-bolt text-white/30 text-xs" />
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
              {t("dossier.decision_brief")} {functionTag} // {briefingType.toUpperCase()}
            </h3>
          </div>
          <div className="bg-tactical-800 border border-white/10 rounded-lg p-4">
            <div className={`text-[10px] font-mono mb-1 uppercase tracking-widest ${tagColor}`}>
              {t("dossier.operational_meaning")}
            </div>
            <p className="text-white font-sans font-medium text-base mb-4">{meaning}</p>

            <div className="text-[10px] font-mono text-white/40 mb-2 uppercase tracking-widest border-t border-white/10 pt-4">
              {t("dossier.recommended_actions")}
            </div>
            <ul className="space-y-2 text-[13px] font-sans text-white/70">
              {actions.map((action, i) => (
                <li key={i} className="flex items-start">
                  <span className="text-alert-critical mr-2">&rsaquo;</span> {action}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Telemetry Data */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <i className="fas fa-chart-line text-white/30 text-xs" />
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
              {t("dossier.telemetry_data")}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-tactical-800 border border-white/5 rounded p-3">
              <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.co_occurring_types")}</div>
              <div className="text-3xl font-black font-mono">{alert.composite_types}</div>
              <div className="mt-2 text-[9px] text-white/40 font-mono leading-tight uppercase">
                {alert.composite_types_list.map((type, i) => (
                  <span key={i}>{type}{i < alert.composite_types_list.length - 1 ? <br /> : ""}</span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-tactical-800 border border-white/5 rounded p-3" style={isCritical ? { borderColor: "rgba(255,42,42,0.2)" } : {}}>
                <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.baseline_multiplier")}</div>
                <div className={`text-3xl font-black font-mono ${isCritical ? "text-alert-critical" : ""}`}>
                  {alert.baseline_multiplier !== null ? alert.baseline_multiplier.toFixed(1) : "--"}
                  <span className={`text-lg ${isCritical ? "text-alert-critical/50" : "text-white/30"}`}>x</span>
                </div>
                <div className="text-[9px] font-mono text-white/25 mt-1">{t("dossier.baseline_reference")}</div>
                {alert.baseline_multiplier !== null && (
                  <div className="mt-2 relative h-2 bg-white/5 rounded-sm overflow-hidden">
                    <div className="absolute left-0 top-0 h-full bg-white/10" style={{ width: `${Math.min(100 / alert.baseline_multiplier * 100, 100)}%` }} />
                    <div className="absolute left-0 top-0 h-full rounded-sm" style={{
                      width: `${Math.min(alert.baseline_multiplier / 6 * 100, 100)}%`,
                      backgroundColor: isCritical ? "#ff2a2a" : alert.baseline_multiplier > 3 ? "#f59e0b" : "#10b981",
                      opacity: 0.8,
                    }} />
                    <div className="absolute top-0 h-full w-px bg-white/40" style={{ left: `${100 / 6 * 100}%` }} title="1x baseline" />
                  </div>
                )}
              </div>
              <div className="bg-tactical-800 border border-white/5 rounded p-3 flex justify-between items-center">
                <div>
                  <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.probability")}</div>
                  <div className="text-xl font-black font-mono">
                    {alert.empirical_probability !== null ? `${(alert.empirical_probability * 100).toFixed(1)}%` : "--"}
                  </div>
                </div>
                {alert.surprise_score !== null && (
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.surprise")}</div>
                    <div className={`text-xs font-black font-mono px-1 rounded border ${
                      alert.is_novel
                        ? "bg-alert-elevated/20 text-alert-elevated border-alert-elevated/30"
                        : "text-white/60 border-white/20"
                    }`}>
                      {alert.surprise_score.toFixed(2)}{alert.is_novel ? ` ${t("alert_card.novel")}` : ""}
                    </div>
                    {alert.surprise_score !== null && (
                      <div className="text-[9px] font-mono text-white/40 mt-1">
                        {alert.surprise_score >= 0.8
                          ? t("dossier.surprise_high")
                          : alert.surprise_score >= 0.6
                          ? t("dossier.surprise_medium")
                          : t("dossier.surprise_low")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Programme Exposure */}
        <ProgrammeExposure
          country={alert.country}
          admin2={alert.admin2}
          geoKey={alert.geo_key}
        />

        {/* Spillover Vectors */}
        {alert.spillover_districts.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">{t("dossier.spillover_vectors")}</h3>
            <div className="flex space-x-2">
              {alert.spillover_districts.map((d) => (
                <div
                  key={`${d.country}-${d.admin2}`}
                  className="flex-1 bg-tactical-800 border border-alert-elevated/30 rounded p-2 flex justify-between items-center"
                >
                  <span className="text-[10px] font-mono uppercase text-white/70">
                    <i className="fas fa-location-crosshairs text-alert-elevated mr-1" />
                    {d.admin2}
                  </span>
                  <span className="text-[10px] font-mono text-white/40">W={d.transport_cost.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Response form (L3) */}
        <ResponseForm alert={alert} actions={actions} />

        {/* Data source attribution */}
        <div className="mt-4 pt-3 border-t border-white/8">
          <p className="text-[9px] font-mono text-white/25 leading-relaxed">
            Source: ACLED (Armed Conflict Location &amp; Event Data). Co-occurrence detection via TREMOR L1 pipeline.
            Baseline period: rolling 52-week window. Methodology: event-type co-occurrence with Bonferroni-corrected significance thresholds.
          </p>
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Update AlertCard with expiry countdown and responded color**

Replace the entire contents of `dashboard/src/components/AlertCard.tsx`:

```tsx
import { useTranslation } from "react-i18next";
import type { Alert } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";

interface Props {
  alert: Alert;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function expiryInfo(expiresAt: string | null): { label: string; urgent: boolean; expired: boolean } | null {
  if (!expiresAt) return null;
  const daysLeft = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "EXPIRED", urgent: true, expired: true };
  if (daysLeft <= 7) return { label: `${daysLeft}d`, urgent: daysLeft <= 3, expired: false };
  return null;
}

export function AlertCard({ alert, isSelected, onSelect }: Props) {
  const { t } = useTranslation();
  const trafficLight = useTrafficLight(alert);

  const isCritical = alert.severity === "critical";
  const isHigh = alert.severity === "high";
  const isElevated = alert.severity === "elevated";

  const severityColor = isCritical
    ? "text-alert-critical"
    : isHigh
    ? "text-alert-high"
    : isElevated
    ? "text-alert-elevated"
    : "text-white/50";

  const borderColor = isCritical
    ? "border-alert-critical/30"
    : isHigh
    ? "border-alert-high/30"
    : isElevated
    ? "border-alert-elevated/20"
    : "border-white/5";

  const bgClass = isCritical
    ? "bg-[rgba(255,42,42,0.1)]"
    : isSelected
    ? "bg-white/5"
    : "bg-tactical-800";

  const leftBorder = isCritical
    ? "bg-alert-critical"
    : isHigh
    ? "bg-alert-elevated"
    : alert.severity === "elevated"
    ? "bg-alert-elevated/50"
    : "bg-white/20";

  const expiry = expiryInfo(alert.expires_at);

  return (
    <button
      type="button"
      onClick={() => onSelect(alert.id)}
      className={`w-full text-left ${bgClass} border ${borderColor} rounded ${isCritical ? "p-4" : "p-3"} cursor-pointer hover:bg-white/5 transition relative overflow-hidden ${expiry?.expired ? "opacity-60" : ""}`}
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${leftBorder}`} />

      <div className="flex justify-between items-start mb-2 pl-2">
        <div>
          <h3 className={`font-bold text-white ${isCritical ? "text-lg" : "text-base"}`}>{alert.admin2}</h3>
          <p className="text-[10px] text-white/60 font-mono uppercase">
            {alert.admin1 ? `${alert.admin1}, ` : ""}{alert.country}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {expiry && (
            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 ${
              expiry.expired
                ? "text-alert-critical bg-alert-critical/20 border border-alert-critical/30"
                : expiry.urgent
                ? "text-alert-critical"
                : "text-white/40"
            }`}>
              {expiry.expired ? t("alert_card.expired") : t("alert_card.expires_in", { days: expiry.label })}
            </span>
          )}
          <span
            className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest ${
              isCritical
                ? "bg-alert-critical text-white"
                : `${severityColor} border ${borderColor}`
            }`}
          >
            {t(`threshold.${alert.severity}`)}
          </span>
        </div>
      </div>

      <div className="pl-2 mt-3 flex space-x-3 text-[10px] font-mono">
        <span className={`${severityColor} border ${borderColor} px-1`}>
          {alert.composite_types} {t("alert_card.types_label")}
        </span>
        {alert.surprise_score !== null && (
          <span className={`${alert.is_novel ? "text-alert-elevated border border-alert-elevated/30" : "text-white/70 border border-white/20"} px-1`}>
            {alert.surprise_score.toFixed(2)}{alert.is_novel ? ` ${t("alert_card.novel")}` : ""}
          </span>
        )}
        {alert.spillover_districts.length > 0 && (
          <span className="text-alert-elevated/70 border border-alert-elevated/20 px-1">
            +{alert.spillover_districts.length} {t("alert_card.spill")}
          </span>
        )}
      </div>

      <div className="pl-2 mt-2 flex items-center space-x-2">
        {alert.status === "responded" ? (
          <>
            <div className="w-2 h-2 rounded-full bg-alert-responded" />
            <span className="text-[9px] font-mono text-alert-responded uppercase">
              {t("alert_card.responded")}
            </span>
          </>
        ) : (
          <>
            <div className={`w-2 h-2 rounded-full ${
              trafficLight.color === "RED" ? "bg-alert-critical"
              : trafficLight.color === "AMBER" ? "bg-alert-elevated"
              : "bg-alert-safe"
            }`} />
            <span className="text-[9px] font-mono text-white/40 uppercase">
              {trafficLight.color === "RED" ? t("alert_card.condition_red") : trafficLight.color === "AMBER" ? t("alert_card.caution") : t("alert_card.nominal")}
            </span>
          </>
        )}
      </div>
    </button>
  );
}
```

- [ ] **Step 3: Add error state to PreferencesDrawer**

In `dashboard/src/components/PreferencesDrawer.tsx`, add an error state. Add `const [error, setError] = useState<string | null>(null);` after the existing state declarations (~line 60).

In the `handleApply` catch block (~line 109), replace `// Silently fail` with:

```ts
setError(t("errors.preferences_failed"));
```

Add the error banner just above the Actions div (before the `{/* Actions */}` comment, ~line 320):

```tsx
{error && (
  <div className="mx-6 mb-2 px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
    <p className="text-[10px] font-mono text-alert-critical">{error}</p>
  </div>
)}
```

Also add `setError(null)` at the beginning of `handleApply`.

- [ ] **Step 4: Add error state to PipelineHealth**

In `dashboard/src/components/PipelineHealth.tsx`, update the `PipelineHealth` component. In the `check` function, add error handling:

Change the useEffect body to:

```ts
const check = async () => {
  try {
    const { data } = await supabase
      .from("pipeline_runs")
      .select("completed_at")
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(1)
      .single();

    if (data?.completed_at) {
      const days = Math.floor(
        (Date.now() - new Date(data.completed_at).getTime()) / (1000 * 60 * 60 * 24)
      );
      setStaleDays(days);
    }
  } catch {
    setStaleDays(-1); // Signal unknown state
  }
};
check();
```

Then update the render. After `const isStale = ...`, add:

```ts
const isUnknown = staleDays === -1;
```

Update the return JSX:

```tsx
return (
  <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest">
    <div className={`w-2 h-2 rounded-full ${isUnknown ? "bg-white/30" : isStale ? "bg-alert-critical" : "bg-alert-safe"} ${isUnknown ? "" : "animate-pulse"}`} />
    <span className={isUnknown ? "text-white/30" : isStale ? "text-alert-critical" : "text-alert-safe"}>
      {isUnknown ? t("errors.pipeline_unknown") : isStale ? t("system.pipeline_degraded") : t("system.pipeline_healthy")}
    </span>
  </div>
);
```

- [ ] **Step 5: Verify build**

Run: `cd C:/Users/emmao/tremor/dashboard && npx tsc --noEmit`
Expected: No type errors.

- [ ] **Step 6: Verify dev server starts**

Run: `cd C:/Users/emmao/tremor/dashboard && npx vite build`
Expected: Build succeeds with no errors.

- [ ] **Step 7: Commit**

```bash
git add dashboard/src/components/Dossier.tsx dashboard/src/components/AlertCard.tsx dashboard/src/components/PreferencesDrawer.tsx dashboard/src/components/PipelineHealth.tsx
git commit -m "feat(dashboard): dossier integration, expiry countdown, typography upgrade, error states across all components"
```

---

## Verification Checklist

After all 8 tasks are complete:

- [ ] `npx tsc --noEmit` passes
- [ ] `npx vite build` succeeds
- [ ] Demo mode: login, see 5 alerts with expiry badges
- [ ] Demo mode: select Soum alert, see Programme Exposure (ACTED, IRC, 20,600 total)
- [ ] Demo mode: baseline multiplier shows "vs. district 52-week average" label
- [ ] Demo mode: submit response, see confirmation dialog, confirm, see submitted state
- [ ] Demo mode: after response, see OutcomeForm appear, record outcome, see summary
- [ ] Demo mode: AlertCard shows cyan "RESPONDED" badge (not green)
- [ ] Demo mode: expired alerts (Logone et Chari) show "EXPIRED" badge and reduced opacity
- [ ] Sentinel feed pauses with prefers-reduced-motion
- [ ] High (#f59e0b) vs Elevated (#facc15) clearly distinguishable
