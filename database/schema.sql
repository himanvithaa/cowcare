-- ========================================================
-- CowCare AI: MySQL Database Schema
-- Intelligent Livestock Health, Nutrition & Emergency Monitoring
-- ========================================================

CREATE DATABASE IF NOT EXISTS cowcare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cowcare_db;

-- 1. Users Table (Role-based authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF') NOT NULL DEFAULT 'OWNER',
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_role (role),
    INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Cow Owners Profile
CREATE TABLE IF NOT EXISTS owners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    farm_name VARCHAR(150),
    address TEXT,
    emergency_phone VARCHAR(30) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Veterinarians Profile
CREATE TABLE IF NOT EXISTS veterinarians (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    license_number VARCHAR(80) NOT NULL UNIQUE,
    clinic_name VARCHAR(150),
    specialization VARCHAR(100) DEFAULT 'Livestock & Bovine Medicine',
    emergency_phone VARCHAR(30) NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Monitoring Facilities
CREATE TABLE IF NOT EXISTS monitoring_facilities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    location VARCHAR(200) NOT NULL,
    contact_person VARCHAR(100),
    contact_phone VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Pens / Stalls
CREATE TABLE IF NOT EXISTS pens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    facility_id INT NOT NULL,
    pen_number VARCHAR(50) NOT NULL,
    capacity INT DEFAULT 10,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (facility_id) REFERENCES monitoring_facilities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Cows Registry
CREATE TABLE IF NOT EXISTS cows (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cowcare_id VARCHAR(50) NOT NULL UNIQUE,
    rfid_tag VARCHAR(50) NOT NULL UNIQUE,
    ear_tag VARCHAR(50) UNIQUE,
    name VARCHAR(80),
    photo_url VARCHAR(255),
    breed VARCHAR(80) NOT NULL,
    date_of_birth DATE,
    estimated_age_months INT,
    sex ENUM('FEMALE', 'MALE') NOT NULL DEFAULT 'FEMALE',
    owner_id INT NOT NULL,
    assigned_vet_id INT,
    facility_id INT,
    pen_id INT,
    current_weight_kg DECIMAL(6, 2) NOT NULL DEFAULT 450.00,
    current_bcs DECIMAL(3, 2) NOT NULL DEFAULT 3.00,
    pregnancy_status ENUM('NOT_PREGNANT', 'PREGNANT', 'UNKNOWN') DEFAULT 'NOT_PREGNANT',
    days_pregnant INT DEFAULT 0,
    lactation_status ENUM('LACTATING', 'DRY', 'HEIFER', 'BULL') DEFAULT 'LACTATING',
    lactation_stage ENUM('EARLY', 'MID', 'LATE', 'DRY', 'NONE') DEFAULT 'MID',
    daily_milk_production_litres DECIMAL(5, 2) DEFAULT 0.00,
    existing_conditions TEXT,
    vaccination_summary TEXT,
    allergies TEXT,
    status ENUM('ACTIVE', 'QUARANTINE', 'SOLD', 'DECEASED') DEFAULT 'ACTIVE',
    registration_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE RESTRICT,
    FOREIGN KEY (assigned_vet_id) REFERENCES veterinarians(id) ON DELETE SET NULL,
    FOREIGN KEY (facility_id) REFERENCES monitoring_facilities(id) ON DELETE SET NULL,
    FOREIGN KEY (pen_id) REFERENCES pens(id) ON DELETE SET NULL,
    INDEX idx_cow_owner (owner_id),
    INDEX idx_cow_vet (assigned_vet_id),
    INDEX idx_cow_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Body Condition Score (BCS) Records
CREATE TABLE IF NOT EXISTS bcs_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    bcs_value DECIMAL(3, 2) NOT NULL,
    assessment_date DATE NOT NULL,
    assessor_id INT,
    assessor_name VARCHAR(100),
    notes TEXT,
    photo_url VARCHAR(255),
    previous_bcs DECIMAL(3, 2),
    bcs_change DECIMAL(3, 2),
    flag_review_required BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (assessor_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_bcs_cow_date (cow_id, assessment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Weight Records
CREATE TABLE IF NOT EXISTS weight_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    weight_kg DECIMAL(6, 2) NOT NULL,
    recorded_date DATE NOT NULL,
    recorded_by_id INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (recorded_by_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_weight_cow_date (cow_id, recorded_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Feed Types Reference
CREATE TABLE IF NOT EXISTS feed_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category ENUM('ROUGHAGE', 'CONCENTRATE', 'SILAGE', 'TMR', 'PASTURE') NOT NULL,
    dry_matter_pct DECIMAL(5, 2) NOT NULL DEFAULT 88.00,
    crude_protein_pct DECIMAL(5, 2) NOT NULL DEFAULT 16.00,
    net_energy_nel_mcal_kg DECIMAL(4, 2) NOT NULL DEFAULT 1.65,
    description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Nutrition Requirement Assessments
CREATE TABLE IF NOT EXISTS nutrition_assessments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    assessment_date DATE NOT NULL,
    body_weight_kg DECIMAL(6, 2) NOT NULL,
    bcs DECIMAL(3, 2) NOT NULL,
    milk_yield_kg DECIMAL(5, 2) DEFAULT 0.00,
    days_in_milk INT DEFAULT 0,
    ambient_temp_c DECIMAL(4, 1) DEFAULT 20.0,
    estimated_dmi_kg DECIMAL(5, 2) NOT NULL,
    net_energy_maint_mcal DECIMAL(5, 2) NOT NULL,
    net_energy_lact_mcal DECIMAL(5, 2) NOT NULL,
    total_net_energy_mcal DECIMAL(5, 2) NOT NULL,
    crude_protein_req_g DECIMAL(6, 1) NOT NULL,
    estimated_water_req_litres DECIMAL(6, 2) NOT NULL,
    equation_reference VARCHAR(255) NOT NULL,
    assumptions_notes TEXT,
    assessment_status ENUM('OPTIMAL', 'DEFICIT_RISK', 'EXCESS_RISK', 'REQUIRES_REVIEW') DEFAULT 'OPTIMAL',
    confidence_score DECIMAL(3, 2) DEFAULT 0.95,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    INDEX idx_nutr_cow (cow_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Feed Intake Events
CREATE TABLE IF NOT EXISTS feed_intake_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    station_id VARCHAR(50) NOT NULL,
    rfid_detected VARCHAR(50) NOT NULL,
    weight_before_kg DECIMAL(6, 3) NOT NULL,
    weight_after_kg DECIMAL(6, 3) NOT NULL,
    feed_disappearance_kg DECIMAL(6, 3) NOT NULL,
    feed_type_id INT,
    feed_moisture_pct DECIMAL(5, 2) DEFAULT 12.00,
    estimated_dmi_consumed_kg DECIMAL(6, 3) NOT NULL,
    duration_seconds INT NOT NULL,
    timestamp DATETIME NOT NULL,
    sensor_id VARCHAR(50) NOT NULL,
    sensor_quality ENUM('VALID', 'NOISY', 'CALIBRATION_ERROR', 'OUTLIER') DEFAULT 'VALID',
    data_source ENUM('REAL_SENSOR', 'MANUAL_ENTRY', 'SIMULATED') NOT NULL DEFAULT 'SIMULATED',
    validation_flag ENUM('VALID', 'SPILLAGE_SUSPECTED', 'NEGATIVE_DISCARDED', 'IMPOSSIBLE_WEIGHT') DEFAULT 'VALID',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (feed_type_id) REFERENCES feed_types(id) ON DELETE SET NULL,
    INDEX idx_feed_cow_time (cow_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. Water Intake Events
CREATE TABLE IF NOT EXISTS water_intake_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    station_id VARCHAR(50) NOT NULL,
    rfid_detected VARCHAR(50) NOT NULL,
    volume_litres DECIMAL(6, 2) NOT NULL,
    duration_seconds INT DEFAULT 60,
    timestamp DATETIME NOT NULL,
    sensor_id VARCHAR(50) NOT NULL,
    sensor_status ENUM('NORMAL', 'ERROR', 'DRIFT') DEFAULT 'NORMAL',
    data_source ENUM('REAL_SENSOR', 'MANUAL_ENTRY', 'SIMULATED') NOT NULL DEFAULT 'SIMULATED',
    measurement_confidence ENUM('HIGH', 'MEDIUM', 'LOW') DEFAULT 'HIGH',
    validation_flag ENUM('VALID', 'ANOMALY_EXCESS', 'ANOMALY_DEFICIT') DEFAULT 'VALID',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    INDEX idx_water_cow_time (cow_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Behavioural Observations
CREATE TABLE IF NOT EXISTS behavioural_observations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    observation_date DATE NOT NULL,
    video_source_name VARCHAR(150),
    feeding_zone_seconds INT DEFAULT 0,
    drinking_zone_seconds INT DEFAULT 0,
    observation_zone_seconds INT DEFAULT 0,
    feeding_visits INT DEFAULT 0,
    drinking_visits INT DEFAULT 0,
    activity_index DECIMAL(4, 2) DEFAULT 1.00,
    tracking_confidence_pct DECIMAL(5, 2) DEFAULT 90.00,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 14. Anomaly Alerts (Transparent rule-based and ML screening)
CREATE TABLE IF NOT EXISTS anomaly_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    cowcare_id VARCHAR(50) NOT NULL,
    observation_timestamp DATETIME NOT NULL,
    triggering_metric VARCHAR(100) NOT NULL,
    baseline_value DECIMAL(8, 2),
    observed_value DECIMAL(8, 2),
    deviation_pct DECIMAL(6, 2),
    rule_triggered VARCHAR(100) NOT NULL,
    rule_description TEXT NOT NULL,
    data_quality_info TEXT,
    recommended_action TEXT NOT NULL,
    assigned_vet_id INT,
    status ENUM('NORMAL', 'MONITOR', 'REVIEW_REQUIRED', 'URGENT_VETERINARY_REVIEW', 'EMERGENCY') NOT NULL DEFAULT 'REVIEW_REQUIRED',
    review_status ENUM('OPEN', 'ACKNOWLEDGED', 'REVIEWED', 'RESOLVED', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    vet_notes TEXT,
    reviewed_at DATETIME,
    reviewed_by_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_vet_id) REFERENCES veterinarians(id) ON DELETE SET NULL,
    FOREIGN KEY (reviewed_by_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_alert_status (status),
    INDEX idx_alert_review (review_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 15. Emergencies (SOS System)
CREATE TABLE IF NOT EXISTS emergencies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    cowcare_id VARCHAR(50) NOT NULL,
    triggered_by_user_id INT NOT NULL,
    trigger_role VARCHAR(50) NOT NULL,
    emergency_type ENUM('SEVERE_TRAUMA', 'ACUTE_BLOAT', 'DYSTOCIA_CALVING', 'SEVERE_MASTITIS', 'SUDDEN_PROSTRATION', 'RESPIRATORY_DISTRESS', 'OTHER') NOT NULL,
    description TEXT NOT NULL,
    location_facility VARCHAR(150),
    location_pen VARCHAR(50),
    owner_id INT NOT NULL,
    assigned_vet_id INT,
    timestamp DATETIME NOT NULL,
    status ENUM('CREATED', 'NOTIFICATION_PENDING', 'NOTIFIED', 'ACKNOWLEDGED', 'VETERINARIAN_ASSIGNED', 'UNDER_REVIEW', 'RESOLVED', 'CANCELLED') NOT NULL DEFAULT 'CREATED',
    cancellation_reason TEXT,
    cancelled_by_id INT,
    acknowledged_at DATETIME,
    acknowledged_by_id INT,
    resolved_at DATETIME,
    resolved_by_id INT,
    resolution_notes TEXT,
    escalation_level INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (triggered_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (owner_id) REFERENCES owners(id) ON DELETE RESTRICT,
    FOREIGN KEY (assigned_vet_id) REFERENCES veterinarians(id) ON DELETE SET NULL,
    FOREIGN KEY (cancelled_by_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (acknowledged_by_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (resolved_by_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_emerg_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 16. Emergency Notifications
CREATE TABLE IF NOT EXISTS emergency_notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emergency_id INT NOT NULL,
    recipient_user_id INT NOT NULL,
    recipient_role VARCHAR(50) NOT NULL,
    recipient_name VARCHAR(120) NOT NULL,
    recipient_contact VARCHAR(120) NOT NULL,
    channel ENUM('IN_APP', 'EMAIL', 'SMS_WHATSAPP') NOT NULL,
    status ENUM('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'CONFIG_MISSING') NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    sent_at DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 17. Notification Attempts Log
CREATE TABLE IF NOT EXISTS notification_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emergency_notification_id INT NOT NULL,
    attempt_number INT NOT NULL DEFAULT 1,
    attempt_time DATETIME NOT NULL,
    status ENUM('SUCCESS', 'FAILED', 'UNCONFIGURED') NOT NULL,
    response_payload TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_notification_id) REFERENCES emergency_notifications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 18. Emergency Status History
CREATE TABLE IF NOT EXISTS emergency_status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emergency_id INT NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by_id INT,
    notes TEXT,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 19. Veterinary Consultations
CREATE TABLE IF NOT EXISTS veterinary_consultations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    vet_id INT NOT NULL,
    consultation_date DATETIME NOT NULL,
    symptoms_observed TEXT NOT NULL,
    clinical_findings TEXT NOT NULL,
    preliminary_assessment TEXT NOT NULL,
    treatment_plan TEXT NOT NULL,
    prescribed_medications TEXT,
    follow_up_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (vet_id) REFERENCES veterinarians(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 20. Vaccination Records
CREATE TABLE IF NOT EXISTS vaccination_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    vaccine_name VARCHAR(120) NOT NULL,
    administered_date DATE NOT NULL,
    next_due_date DATE,
    administered_by VARCHAR(120),
    batch_number VARCHAR(80),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 21. Appointments
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cow_id INT NOT NULL,
    requested_by_user_id INT NOT NULL,
    vet_id INT NOT NULL,
    appointment_date DATETIME NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cow_id) REFERENCES cows(id) ON DELETE CASCADE,
    FOREIGN KEY (requested_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (vet_id) REFERENCES veterinarians(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 22. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INT,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
