# CowCare AI — System Architecture & Scientific Reference

## 1. System Overview
**CowCare AI** is an intelligent, evidence-based livestock health, nutrition, and emergency monitoring system built for commercial dairy cattle organizations, veterinarians, farm owners, and monitoring staff.

The system integrates:
- **Digital Health Passports** for individual cattle with unique CowCare IDs and RFID tags.
- **Body Condition Scoring (BCS)** module tracking changes against a 5-point dairy condition scale.
- **Personalized Nutrition Requirement Engine** utilizing peer-reviewed National Research Council (NRC 2001) equations.
- **Individual RFID Food and Water Intake Telemetry** with physical sensor validation (negative disappearance, meal duration, spillage detection).
- **Computer Vision Pen Surveillance** leveraging Ultralytics YOLO & OpenCV for zone residency tracking.
- **Explainable Health Anomaly Screening Engine** using individual 7-day rolling baselines and Scikit-learn multivariate outlier scoring.
- **Mission-Critical Emergency SOS System** featuring persistent state logging, multi-channel alerting (In-App, SMTP, SMS), and autonomous unacknowledged escalation.

---

## 2. Architecture Diagram

```
+---------------------------------------------------------------------------------+
|                                 REACT FRONTEND                                  |
| (Vite + React Router + Tailwind CSS + Recharts + Lucide + HTML5 Print Styles)  |
+---------------------------------------------------------------------------------+
                                        | (HTTP / REST + JWT Bearer)
                                        v
+---------------------------------------------------------------------------------+
|                                FLASK BACKEND                                    |
| +-----------------------------------------------------------------------------+ |
| | REST API Controllers (Auth, Cows, BCS, Nutrition, Intake, Anomalies, SOS)   | |
| +-----------------------------------------------------------------------------+ |
| | Business Logic Engines:                                                     | |
| |  - NRC (2001) Dairy Nutrition Engine (nutrition_engine.py)                  | |
| |  - Sensor Validation & Simulator (sensor_simulator.py)                       | |
| |  - Explainable Anomaly Screening & Isolation Forest (anomaly_screening.py)  | |
| |  - Emergency SOS & Escalation Router (emergency_sos.py)                     | |
| +-----------------------------------------------------------------------------+ |
| | AI / Computer Vision Engine (OpenCV + Ultralytics YOLOv8) (video_analyzer.py)| |
| +-----------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------+
                                        | (SQLAlchemy ORM / PyMySQL)
                                        v
+---------------------------------------------------------------------------------+
|                               DATABASE TIER                                     |
| MySQL 8.0 (Production Target) / SQLite (Seamless Local Auto-Fallback)           |
| Normalized Tables: users, owners, veterinarians, cows, bcs_records,            |
| feed_intake_events, water_intake_events, anomaly_alerts, emergencies...         |
+---------------------------------------------------------------------------------+
```

---

## 3. Scientific Equations & Literature Citations

### A. Dry Matter Intake (DMI) — Lactating Dairy Cattle
- **Source**: National Research Council (NRC). (2001). *Nutrient Requirements of Dairy Cattle: 7th Revised Edition*, Eq 1-2.
- **Formula**:
  $$DMI = \left(0.372 \times 4\% FCM + 0.0968 \times BW^{0.75}\right) \times \left[1 - e^{-0.192 \times (WOL + 3.67)}\right]$$
  where:
  - $4\% FCM = (0.4 \times Milk_{kg}) + \left(15.0 \times \frac{Fat\%}{100} \times Milk_{kg}\right)$ (Gaines, 1928)
  - $WOL$ = Weeks of lactation ($\frac{DIM}{7}$)
  - $BW^{0.75}$ = Metabolic body weight (Kleiber, 1961)

### B. Net Energy for Lactation & Maintenance ($NE_L$)
- **Source**: NRC (2001) Chapter 2: Energy Requirements.
- **Formulas**:
  - Net Energy for Maintenance: $NE_M = 0.080 \times BW^{0.75} \text{ Mcal/day}$
  - Net Energy for Milk: $NE_L / \text{kg} \approx 0.70 \text{ Mcal/kg 3.8\% fat milk}$
  - Gestation Energy (> 210 days pregnant): $+2.8 \text{ Mcal/day}$
  - Total Target: $NE_{Total} = NE_M + NE_L + NE_{preg}$

### C. Estimated Drinking Water Requirement
- **Source**: Murphy, M. R., Davis, C. L., & McCoy, G. C. (1983). *Factors Affecting Drinking Water Intake of Holstein Cows*. J Dairy Sci 66(3):611-619.
- **Formula**:
  $$\text{Water (L/day)} = 15.99 + (1.58 \times DMI_{kg}) + (0.90 \times Milk_{kg}) + (0.05 \times Na_g) + 1.20 \times (Temp_C - 10)$$
  For dry cattle:
  $$\text{Water (L/day)} = -26.12 + (0.08 \times BW) + (2.47 \times DMI) + (0.42 \times Temp_C)$$

---

## 4. Operational Anomaly Detection Rules

All rules operate on **individual historical baselines** rather than arbitrary population thresholds:
1. `RULE-INTAKE-FEED-01`: Feed disappearance drop > 25% below 7-day individual baseline $\rightarrow$ `REVIEW_REQUIRED`.
2. `RULE-INTAKE-FEED-02`: Feed disappearance drop > 50% below baseline $\rightarrow$ `URGENT_VETERINARY_REVIEW`.
3. `RULE-INTAKE-WATER-01`: Drinking water volume > 40% below baseline/requirement $\rightarrow$ `REVIEW_REQUIRED`.
4. `RULE-INTAKE-WATER-02`: Water intake > 65% below baseline/requirement $\rightarrow$ `URGENT_VETERINARY_REVIEW`.
5. `RULE-BCS-RAPID-DROP`: BCS loss $\ge 0.50$ units within $\le 30$ days $\rightarrow$ `REVIEW_REQUIRED` (Risk of subclinical ketosis).
6. `RULE-ML-ISOLATION-FOREST`: Unsupervised multivariate outlier flag across $[DMI, \text{Water}, \text{Duration}, \text{Visits}]$ $\rightarrow$ `MONITOR`.

---

## 5. Emergency SOS Multi-Channel State Machine

```
[SOS TRIGGERED] 
       │
       ▼
 [CREATED] ────► [NOTIFICATION_PENDING]
                       │
                       ▼
                   [NOTIFIED]
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
  [ACKNOWLEDGED]               [ESCALATION (Timer > 15m)]
         │                           │
         ▼                           ▼
[UNDER_REVIEW / RESOLVED]     [BACKUP SUPERVISOR ALERTED]
```
