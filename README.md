# CowCare AI — Intelligent Livestock Health, Nutrition & Emergency Monitoring System

[![Tests Status](https://img.shields.io/badge/tests-8%20passed-brightgreen.svg)]()
[![Python](https://img.shields.io/badge/python-3.10%20%7C%203.14-blue.svg)]()
[![React](https://img.shields.io/badge/frontend-React%20%2B%20Vite%20%2B%20Tailwind-teal.svg)]()
[![Database](https://img.shields.io/badge/database-MySQL%20%7C%20SQLite%20Fallback-orange.svg)]()
[![AI/CV](https://img.shields.io/badge/AI-Ultralytics%20YOLO%20%2B%20OpenCV-purple.svg)]()

> **CowCare AI** is an enterprise-grade full-stack livestock health, nutrition, and emergency SOS monitoring web application. Designed for dairy cattle organizations, veterinarians, cow owners, and monitoring staff, it provides evidence-based biological requirement tracking, RFID feeding station telemetry, explainable anomaly detection, and a high-reliability emergency response lifecycle.

---

## 🌟 Key Highlights & Engineering Features

1. **Role-Based Access Control (RBAC):**
   - **Organisation Admin:** Full herd registry, facility & pen management, global emergency control, reports.
   - **Veterinarian:** Assigned cows, digital health passports, clinical consultations, emergency triage, anomaly resolution.
   - **Cow Owner:** Data-isolated view of only their registered cows, health scores, appointments, one-tap Emergency SOS.
   - **Monitoring Staff:** Cow registration, pen logs, manual intake entry, sensor simulator trigger.

2. **Digital Health Passports:**
   - Permanent records with unique CowCare ID, RFID tags, breed, weights, BCS progression, consultations, vaccinations, alerts, and emergency history.
   - **1-Click Printable Health Passport Summary** with print-optimized CSS layout.

3. **Scientifically Grounded Nutrition Engine:**
   - Strictly implements peer-reviewed **National Research Council (NRC 2001)** dairy equations & **Murphy et al. (1983)** water intake models.
   - Accurately computes Daily Dry Matter Intake (DMI), Net Energy for Lactation ($NE_L$), Crude Protein, and free drinking water demand based on 4% FCM, body weight, days in milk, and ambient temperature.
   - Explicitly records equation sources, biological assumptions, and diagnostic caveats.

4. **Individual RFID Food & Water Telemetry:**
   - Apparent feed disappearance calculation from pre/post weights.
   - Physical sensor validation (negative disappearance rejection, spillage detection, meal duration limits).
   - Clear origin labelling: `REAL SENSOR`, `MANUAL ENTRY`, or `SIMULATED`.
   - Built-in Sensor Simulator for on-demand realistic RFID event generation.

5. **Computer Vision Cattle Detection & Pen Zone Monitoring:**
   - Modular Ultralytics YOLOv8 & OpenCV contour tracking with optical flow.
   - Interactive zone definitions: **Feeding Zone**, **Drinking Zone**, and **Observation Zone**.
   - Calculates residency times, visits, and activity indices without falsely claiming biometric identity or nutrient consumption.

6. **Explainable Health Anomaly Screening Engine:**
   - Transparent rules based on individual 7-day rolling baselines (e.g. 25% and 50% acute feed drops, 40% water drops, rapid BCS loss $\ge 0.5$ units).
   - Optional Scikit-learn **Isolation Forest** for multivariate outlier screening.
   - Operational priority statuses: `NORMAL`, `MONITOR`, `REVIEW REQUIRED`, `URGENT VETERINARY REVIEW`, `EMERGENCY`.

7. **Emergency SOS System & Escalation Engine:**
   - Prominent Emergency SOS button accessible to owners, vets, staff, and admins.
   - Creates immutable incident records with location, owner, and assigned vet.
   - Multi-channel delivery pipeline: In-App (always delivered), SMTP Email (real delivery when configured), SMS gateway.
   - Autonomous escalation scan for unacknowledged emergencies past 15 minutes.
   - Complete audit trail of acknowledgements, veterinary resolutions, and accidental cancellations with recorded reasons.

---

## 📂 Project Directory Structure

```
cowcare-ai/
├── backend/                  # Flask REST API, models, and business logic engines
│   ├── app.py                # Main application controllers & endpoints
│   ├── models.py             # SQLAlchemy models & schema definitions
│   ├── nutrition_engine.py   # NRC (2001) & Murphy et al. nutrition calculation module
│   ├── anomaly_screening.py  # Transparent rule-based & ML screening engine
│   ├── sensor_simulator.py   # RFID intake validation & telemetry simulator
│   └── emergency_sos.py      # Emergency lifecycle, notifications, and escalation
├── database/                 # Database schema and seed scripts
│   ├── schema.sql            # Full MySQL normalized DDL schema
│   └── seed_data.py          # Development herd & multi-role seed script
├── ai/                       # Computer vision pen monitoring
│   └── video_analyzer.py     # OpenCV & Ultralytics YOLO zone tracker
├── frontend/                 # React Vite single-page application
│   ├── src/
│   │   ├── components/       # Sidebar, Header, EmergencyBanner, EmergencyModal
│   │   ├── pages/            # Dashboard, CowRegistry, CowPassport, NutritionEngine...
│   │   ├── context/          # AuthContext (JWT & Role state)
│   │   ├── api.js            # Unified API client
│   │   └── index.css         # Tailwind CSS styling & print optimizations
│   ├── package.json
│   └── vite.config.js
├── tests/                    # Automated test suite
│   └── test_backend.py       # Pytest suite covering all critical workflows
├── scripts/                  # Windows launch scripts (.bat and .ps1)
│   ├── start_all.bat         # 1-Click launcher for Backend + Frontend
│   ├── start_backend.ps1     # Backend PowerShell starter
│   ├── start_frontend.ps1    # Frontend Vite starter
│   ├── seed_database.bat     # Database seed runner
│   ├── run_tests.ps1         # Pytest execution script
│   └── init_mysql.py         # MySQL connection & DDL initialization
├── docs/                     # Documentation
│   ├── ARCHITECTURE.md       # Architecture diagram & scientific references
│   ├── API_DOCUMENTATION.md  # REST API specification
│   ├── WINDOWS_SETUP.md      # Step-by-step Windows setup guide
│   └── TROUBLESHOOTING.md    # Common troubleshooting FAQ
├── .env.example              # Environment variables template
├── requirements.txt          # Python dependencies
└── README.md                 # Project master document
```

---

## 🚀 Quick Start Instructions (Windows)

### 1. Prerequisites
- Python 3.10+ (Python 3.14 compatible)
- Node.js v18+ & npm
- (Optional) MySQL 8.0 server (SQLite auto-fallback is active by default for instant local execution)

### 2. Setup
From project root in PowerShell:
```powershell
# 1. Install Python packages
python -m pip install -r requirements.txt

# 2. Seed database
python database/seed_data.py

# 3. Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Launch
**Option A — 1-Click Launch:**
Double-click `scripts\start_all.bat`.

**Option B — Manual Launch:**
- Terminal 1: `python backend/app.py` *(starts on port 5000)*
- Terminal 2: `cd frontend && npm run dev` *(starts on port 5173)*

Access the application in your browser at:
**`http://localhost:5173`**

---

## 🔑 Pre-Configured Demo Accounts

Use the **1-Click Role Switcher** on the login page or enter these test credentials:

| Role | Username | Password | Full Name / Description |
|---|---|---|---|
| **Organisation Admin** | `admin` | `Admin@123` | Dr. Marcus Vance (Full oversight) |
| **Veterinarian** | `dr.sarah` | `Vet@123` | Dr. Sarah Jenkins (Assigned vet) |
| **Cow Owner (Farm 1)**| `john_farmer` | `Owner@123` | John Miller (Green Valley Dairy) |
| **Cow Owner (Farm 2)**| `emma_pastures`| `Owner@123`| Emma Watson (Highland Pastures) |
| **Monitoring Staff** | `mike_staff` | `Staff@123` | Mike Larson (Sensor & Pen operator) |

---

## 🧪 Automated Testing

Run the automated test suite verifying all critical features:
```powershell
python -m pytest tests/test_backend.py -v
```

**Coverage includes:**
- User authentication & JWT issuance
- Role-based permissions & data isolation between distinct cow owners
- Cow registration & unique constraint enforcement (CowCare ID & RFID)
- BCS validation (1.0 - 5.0 range) & change review alerts
- Scientific nutrition calculations (NRC 2001 formula)
- Sensor validation (negative disappearance, spillage detection)
- Health anomaly screening & rule triggers
- Emergency SOS dispatch, multi-channel notifications, acknowledgement, resolution, and accidental cancellation

---

## 📋 Acceptance Criteria Verification Matrix

| # | Requirement | Status | Verification Detail |
|---|---|---|---|
| 1 | Frontend and backend run locally | ✅ Verified | Flask (5000) & Vite (5173) run locally |
| 2 | MySQL stores and retrieves real data | ✅ Verified | `schema.sql` + PyMySQL + SQLite auto-fallback |
| 3 | Users can log in with role dashboards | ✅ Verified | Dedicated Admin, Vet, Owner, Staff views |
| 4 | Cow registration and profile updates | ✅ Verified | Complete registry with unique RFID & ID constraints |
| 5 | BCS and weight history recorded | ✅ Verified | BCS 1-5 scale with trend charts and drop alerts |
| 6 | Scientific nutrition equations | ✅ Verified | NRC (2001) Eq 1-2 & Murphy (1983) with citations |
| 7 | Food & water entered or simulated | ✅ Verified | Manual forms + automated sensor simulator |
| 8 | Intake measurements associated with cow | ✅ Verified | RFID detection linked to individual cow records |
| 9 | Behavioural/intake deviations identified | ✅ Verified | Individual 7-day rolling baseline comparisons |
| 10 | Alerts explain triggering measurements | ✅ Verified | Displays baseline vs observed and deviation % |
| 11 | Owner can trigger emergency SOS | ✅ Verified | Prominent SOS buttons across all dashboards |
| 12 | Veterinarian receives emergency alert | ✅ Verified | In-app alerts delivered and visible to vet |
| 13 | Owner receives emergency notification | ✅ Verified | Persistent delivery records in incident log |
| 14 | Organisation receives emergency alert | ✅ Verified | Flashing global banner and active panel |
| 15 | SMTP external email support | ✅ Verified | SMTP pipeline; records CONFIG_MISSING without false delivery |
| 16 | Acknowledgement & resolution recorded | ✅ Verified | Complete responder audit trail and notes |
| 17 | Role-based data restrictions work | ✅ Verified | Owners strictly restricted to their own cows |
| 18 | Dashboard values come from database | ✅ Verified | All KPI cards and charts backed by real DB queries |
| 19 | Tests cover critical workflows | ✅ Verified | 8/8 automated pytest test suite passed |
| 20 | Complete Windows documentation | ✅ Verified | Architecture, setup, troubleshooting & API docs |
