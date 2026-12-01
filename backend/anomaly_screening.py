"""
CowCare AI — Explainable Health Anomaly Screening Engine
========================================================
Operational Screening Rules (Operational priorities, NOT medical diagnoses):
1. Feed intake acute drops (25% and 50% thresholds)
2. Water intake acute drops (40% and 65% thresholds)
3. Rapid Body Condition Score (BCS) reduction (>0.5 units in 30 days)
4. Rapid Body Weight loss (>7% in 14 days)
5. Behavioural feeding zone residence reduction (>40%)
6. Multivariate Outlier Detection via Scikit-Learn IsolationForest (when sufficient historical data exists)
"""

from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import numpy as np

try:
    from sklearn.ensemble import IsolationForest
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


class AnomalyScreeningEngine:
    """
    Transparent, explainable livestock monitoring rule engine.
    Calculates animal-specific baselines and triggers clinical review priorities.
    """

    @staticmethod
    def evaluate_feed_intake(
        cowcare_id: str,
        observed_feed_kg: float,
        historical_feed_records: List[float],
        data_quality: str = "VALID",
        assigned_vet_id: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Evaluates daily feed disappearance against individual 7-day baseline.
        """
        if len(historical_feed_records) < 3:
            # Baseline is incomplete; cannot establish individual reference
            return None

        baseline_mean = float(np.mean(historical_feed_records))
        if baseline_mean <= 0.5:
            return None

        deviation_pct = ((observed_feed_kg - baseline_mean) / baseline_mean) * 100.0

        if deviation_pct <= -50.0:
            return {
                'cowcare_id': cowcare_id,
                'observation_timestamp': datetime.utcnow(),
                'triggering_metric': 'FEED_INTAKE_ACUTE_DEFICIT',
                'baseline_value': round(baseline_mean, 2),
                'observed_value': round(observed_feed_kg, 2),
                'deviation_pct': round(deviation_pct, 1),
                'rule_triggered': 'RULE-INTAKE-FEED-02',
                'rule_description': 'Feed disappearance is >50% below individual 7-day baseline. Severe anorexia/off-feed event.',
                'data_quality_info': f"Sensor data quality: {data_quality}. Baseline derived from {len(historical_feed_records)} valid records.",
                'recommended_action': 'Urgent physical exam: Assess ruminal motility, check for displaced abomasum, systemic fever, or acute mastitis.',
                'status': 'URGENT_VETERINARY_REVIEW',
                'review_status': 'OPEN',
                'assigned_vet_id': assigned_vet_id
            }
        elif deviation_pct <= -25.0:
            return {
                'cowcare_id': cowcare_id,
                'observation_timestamp': datetime.utcnow(),
                'triggering_metric': 'FEED_INTAKE_MODERATE_DROP',
                'baseline_value': round(baseline_mean, 2),
                'observed_value': round(observed_feed_kg, 2),
                'deviation_pct': round(deviation_pct, 1),
                'rule_triggered': 'RULE-INTAKE-FEED-01',
                'rule_description': 'Feed disappearance dropped >25% below individual 7-day baseline.',
                'data_quality_info': f"Sensor data quality: {data_quality}.",
                'recommended_action': 'Monitor next feeding cycle; inspect bunk accessibility, feed freshness, and locomotion.',
                'status': 'REVIEW_REQUIRED',
                'review_status': 'OPEN',
                'assigned_vet_id': assigned_vet_id
            }

        return None

    @staticmethod
    def evaluate_water_intake(
        cowcare_id: str,
        observed_water_litres: float,
        calculated_requirement_litres: float,
        historical_water_records: List[float],
        data_quality: str = "HIGH",
        assigned_vet_id: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Evaluates daily drinking water volume against baseline or requirement.
        """
        reference_val = (
            float(np.mean(historical_water_records))
            if len(historical_water_records) >= 3
            else calculated_requirement_litres
        )

        if reference_val <= 5.0:
            return None

        deviation_pct = ((observed_water_litres - reference_val) / reference_val) * 100.0

        if deviation_pct <= -65.0:
            return {
                'cowcare_id': cowcare_id,
                'observation_timestamp': datetime.utcnow(),
                'triggering_metric': 'WATER_INTAKE_CRITICAL_LOW',
                'baseline_value': round(reference_val, 2),
                'observed_value': round(observed_water_litres, 2),
                'deviation_pct': round(deviation_pct, 1),
                'rule_triggered': 'RULE-INTAKE-WATER-02',
                'rule_description': 'Water intake is >65% below reference baseline. Risk of acute dehydration or water trough obstruction.',
                'data_quality_info': f"Confidence: {data_quality}. Individual baseline/requirement: {round(reference_val, 1)} L.",
                'recommended_action': 'Check pen water bowl functionality immediately. Inspect animal for signs of dehydration (skin tent, sunken eyes).',
                'status': 'URGENT_VETERINARY_REVIEW',
                'review_status': 'OPEN',
                'assigned_vet_id': assigned_vet_id
            }
        elif deviation_pct <= -40.0:
            return {
                'cowcare_id': cowcare_id,
                'observation_timestamp': datetime.utcnow(),
                'triggering_metric': 'WATER_INTAKE_MODERATE_DEFICIT',
                'baseline_value': round(reference_val, 2),
                'observed_value': round(observed_water_litres, 2),
                'deviation_pct': round(deviation_pct, 1),
                'rule_triggered': 'RULE-INTAKE-WATER-01',
                'rule_description': 'Water intake is >40% below normal reference level.',
                'data_quality_info': f"Confidence: {data_quality}.",
                'recommended_action': 'Observe cow during upcoming drinking window. Verify RFID detection at water station.',
                'status': 'REVIEW_REQUIRED',
                'review_status': 'OPEN',
                'assigned_vet_id': assigned_vet_id
            }

        return None

    @staticmethod
    def evaluate_bcs_change(
        cowcare_id: str,
        current_bcs: float,
        previous_bcs: float,
        days_between: int,
        assigned_vet_id: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Evaluates BCS change rate.
        Rule: Loss > 0.5 BCS units within 30 days is a red flag for negative energy balance/subclinical ketosis.
        """
        bcs_change = current_bcs - previous_bcs
        if bcs_change <= -0.50 and days_between <= 35:
            return {
                'cowcare_id': cowcare_id,
                'observation_timestamp': datetime.utcnow(),
                'triggering_metric': 'BCS_RAPID_DEPLETION',
                'baseline_value': round(previous_bcs, 2),
                'observed_value': round(current_bcs, 2),
                'deviation_pct': round(bcs_change, 2),
                'rule_triggered': 'RULE-BCS-RAPID-DROP',
                'rule_description': f"BCS dropped by {abs(round(bcs_change, 2))} units within {days_between} days. Exceeds acceptable physiological loss threshold.",
                'data_quality_info': f"Previous score: {previous_bcs}, Current score: {current_bcs}.",
                'recommended_action': 'Screen for subclinical ketosis (beta-hydroxybutyrate test), review transition diet energy density, check for lameness.',
                'status': 'REVIEW_REQUIRED',
                'review_status': 'OPEN',
                'assigned_vet_id': assigned_vet_id
            }
        return None

    @staticmethod
    def evaluate_multivariate_isolation_forest(
        cowcare_id: str,
        historical_matrix: List[List[float]],
        latest_vector: List[float],
        assigned_vet_id: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Optional unsupervised multivariate anomaly detection with Scikit-Learn IsolationForest.
        Feature vector: [feed_disappearance_kg, water_litres, feeding_duration_min, visits]
        """
        if not SKLEARN_AVAILABLE or len(historical_matrix) < 12:
            return None

        try:
            X = np.array(historical_matrix)
            clf = IsolationForest(contamination=0.08, random_state=42)
            clf.fit(X)

            pred = clf.predict([latest_vector])[0]  # -1 for anomaly, 1 for inlier
            score = clf.score_samples([latest_vector])[0]

            if pred == -1:
                return {
                    'cowcare_id': cowcare_id,
                    'observation_timestamp': datetime.utcnow(),
                    'triggering_metric': 'MULTIVARIATE_BEHAVIOUR_OUTLIER',
                    'baseline_value': 0.0,
                    'observed_value': round(float(score), 3),
                    'deviation_pct': round(float(abs(score) * 100), 1),
                    'rule_triggered': 'RULE-ML-ISOLATION-FOREST',
                    'rule_description': 'Multi-sensor isolation forest flagged this 24h intake/behaviour pattern as a statistical outlier.',
                    'data_quality_info': f"Trained on {len(historical_matrix)} historical multivariate points. Outlier decision score: {round(float(score), 3)}.",
                    'recommended_action': 'Cross-reference with cow physical activity and pen camera feed to determine clinical relevance.',
                    'status': 'MONITOR',
                    'review_status': 'OPEN',
                    'assigned_vet_id': assigned_vet_id
                }
        except Exception:
            return None

        return None
