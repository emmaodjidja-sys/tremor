"""
Quarterly validation report (Chowdhury contamination-aware).
Queries alert_responses, classifies outcomes into:
  - clean (no intervention, outcome observed)
  - contaminated (intervention present)
Computes TPR, FPR, PPV separately for each category.
"""


def generate_validation_report(supabase_client):
    """
    Queries alert_responses joined with alerts.

    Parameters:
      supabase_client: authenticated Supabase client with service_role key

    Returns JSON:
    {
      "period": "2026-Q2",
      "total_alerts": 45,
      "total_with_response": 38,
      "clean_observations": {
        "n": 12,
        "true_positive": 9,
        "false_positive": 3,
        "tpr": 0.75,
        "fpr": 0.25
      },
      "contaminated_observations": {
        "n": 26,
        "intervention_present_violence_yes": 18,
        "intervention_present_violence_no": 8,
        "note": "Outcomes contaminated by intervention; not used for signal validation"
      },
      "false_negatives": {
        "n": 5,
        "note": "Districts with violence surges not preceded by composite detection"
      },
      "beneficiary_impact": {
        "total_days_interrupted": 4200,
        "from_false_positives": 1800
      }
    }
    """
    raise NotImplementedError(
        "Validation report requires operational alert_responses data. "
        "Available after L4 deployment with response tracking."
    )
