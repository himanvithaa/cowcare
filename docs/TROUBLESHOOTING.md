# CowCare AI — Troubleshooting Guide

### 1. Database Connection Issues
- **Symptom:** `Can't connect to MySQL server on 'localhost'`
- **Resolution:**
  - Verify your MySQL Windows service is started: `Get-Service -Name MySQL* | Start-Service`.
  - Alternatively, leave `DATABASE_URL=sqlite:///cowcare.db` in `.env`. CowCare AI will operate seamlessly using local SQLite without needing a running MySQL service.

### 2. Port Already in Use
- **Symptom:** `Address already in use: 5000` or `5173`
- **Resolution:**
  ```powershell
  # Check which process is using port 5000
  Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process
  ```

### 3. Missing Python Packages
- **Symptom:** `ModuleNotFoundError: No module named 'flask_sqlalchemy'`
- **Resolution:**
  ```powershell
  python -m pip install -r requirements.txt
  ```

### 4. Computer Vision / YOLO Model Weights
- **Symptom:** Camera inference errors or slow download of `yolov8n.pt`.
- **Resolution:**
  - CowCare AI implements a modular computer vision architecture. If Ultralytics model weights are unavailable or PyTorch network downloads fail, the system automatically falls back to OpenCV background subtraction and motion contour tracking. The rest of the platform never stalls.
  - To test pen detection without an external camera, click the **"Generate & Analyze Synthetic Pen Video"** button on the `Pen Vision / Zones` screen.

### 5. Email Notification Delivery
- **Symptom:** Emergency notifications say `CONFIG_MISSING`.
- **Resolution:**
  - This is intentional behavior: CowCare AI never falsely claims an email was transmitted when SMTP credentials are not configured in `.env`.
  - In-app alerts are delivered immediately and permanently recorded in the database regardless of SMTP configuration.
  - To enable real SMTP delivery, supply `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASSWORD` in `.env`.
