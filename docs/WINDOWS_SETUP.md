# CowCare AI — Windows Setup & Deployment Guide

This guide details the exact steps to configure, seed, and run CowCare AI on a Windows operating system.

---

## 1. Prerequisites
- **Python 3.10+** (Tested on Python 3.14)
- **Node.js v18+** & **npm** (Tested on Node v24.14)
- **MySQL 8.0+** (Optional: SQLite auto-fallback is enabled out of the box for immediate development and testing).

---

## 2. Environment Configuration
From the project root:
```powershell
# Copy the environment template
Copy-Item .env.example .env
```

If connecting to a running MySQL server, configure `.env`:
```ini
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=cowcare_db
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/cowcare_db
```
*Note: If `DATABASE_URL` is left empty or points to SQLite, the application automatically uses `sqlite:///cowcare.db` so you can test immediately without setting up a MySQL server.*

---

## 3. Backend Setup
In a PowerShell terminal:
```powershell
# Install Python packages
python -m pip install -r requirements.txt

# Seed the database with sample cattle, users, and sensor events
python database/seed_data.py
```

---

## 4. Frontend Setup
In the `frontend` subdirectory:
```powershell
cd frontend
npm install
cd ..
```

---

## 5. Starting the Application
You can start both servers using the provided scripts or manually:

### Option A: 1-Click Launch (Recommended)
Double-click:
`scripts\start_all.bat`

### Option B: Separate PowerShell Windows
**Terminal 1 (Backend):**
```powershell
.\scripts\start_backend.ps1
# Or: python backend/app.py
```
*Runs on `http://localhost:5000`*

**Terminal 2 (Frontend):**
```powershell
.\scripts\start_frontend.ps1
# Or: cd frontend && npm run dev
```
*Runs on `http://localhost:5173`*

Open your browser at **`http://localhost:5173`**.

---

## 6. Running Automated Tests
```powershell
.\scripts\run_tests.ps1
# Or: python -m pytest tests/test_backend.py -v
```

---

## 7. Sample Accounts for Testing
The seed script provisions pre-configured accounts for all 4 roles:

| Role | Username | Password | Notes |
|---|---|---|---|
| **Admin** | `admin` | `Admin@123` | Full herd, pen & emergency oversight |
| **Veterinarian** | `dr.sarah` | `Vet@123` | Dr. Sarah Jenkins (Bovine Medicine) |
| **Cow Owner** | `john_farmer` | `Owner@123` | John Miller (Green Valley Dairy) |
| **Cow Owner 2** | `emma_pastures`| `Owner@123` | Emma Watson (Highland Pastures) |
| **Monitoring Staff**| `mike_staff` | `Staff@123` | Mike Larson (Sensor & Pen Operator) |

*Use the 1-Click Role Switcher on the login screen for rapid testing.*
