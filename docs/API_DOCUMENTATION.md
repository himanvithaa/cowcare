# CowCare AI — REST API Documentation

All secured endpoints require HTTP Header:
`Authorization: Bearer <JWT_ACCESS_TOKEN>`

## 1. Authentication
- `POST /api/auth/register`
  - Body: `{ username, email, password, full_name, role, phone, farm_name?, license_number? }`
  - Roles: `ADMIN`, `VETERINARIAN`, `OWNER`, `MONITORING_STAFF`
- `POST /api/auth/login`
  - Body: `{ username, password }`
  - Returns: `{ access_token, user: { id, username, role, full_name } }`
- `GET /api/auth/me`
  - Returns current authenticated user record.

## 2. Cows & Digital Health Passports
- `GET /api/cows`
  - Query parameters: `search`, `status`, `facility_id`, `assigned_to_me`
  - Owner role restriction: Automatically scoped to cows owned by requester.
- `POST /api/cows`
  - Body: `{ cowcare_id, rfid_tag, ear_tag, name, breed, date_of_birth, owner_id, assigned_vet_id, facility_id, pen_id, current_weight_kg, current_bcs, lactation_status, daily_milk_production_litres }`
  - Enforces unique CowCare ID and RFID tag constraints.
- `GET /api/cows/<id>`
  - Returns complete Digital Health Passport: identity, historical BCS chart data, weights, nutrition assessments, consultations, vaccinations, alerts, emergencies.
- `PUT /api/cows/<id>`
  - Update cow demographics or status.
- `DELETE /api/cows/<id>`
  - Admin only deletion.

## 3. Body Condition Score (BCS) & Weights
- `POST /api/cows/<id>/bcs`
  - Body: `{ bcs_value, assessment_date, notes, photo_url }`
  - Validates 1.0 to 5.0 dairy scale; flags review if change > 0.5.
- `POST /api/cows/<id>/weights`
  - Body: `{ weight_kg, recorded_date, notes }`

## 4. Personalized Nutrition Engine
- `POST /api/cows/<id>/nutrition/calculate`
  - Body: `{ body_weight_kg, bcs, daily_milk_production_litres, days_pregnant, ambient_temp_c }`
  - Returns: `{ assessment, details: { estimated_dmi_kg, total_net_energy_mcal, crude_protein_req_g, estimated_water_req_litres, equation_reference, assumptions_notes, confidence_score } }`

## 5. Intake Monitoring & Simulator
- `GET /api/cows/<id>/feed-intake`
  - Returns recent events and aggregated daily totals (feed disappearance kg, DMI kg, duration, target reference).
- `POST /api/intake/feed/manual`
  - Body: `{ cow_id, station_id, weight_before_kg, weight_after_kg, duration_seconds, feed_moisture_pct }`
- `POST /api/intake/simulate`
  - Body: `{ cow_id?, days }`
  - Generates realistic RFID smart bunk feeds tagged `SIMULATED`.
- `GET /api/cows/<id>/water-intake`
  - Returns water flow meter events and daily aggregate comparison.
- `POST /api/intake/water/manual`
  - Body: `{ cow_id, station_id, volume_litres, duration_seconds }`

## 6. Vision & Pen Behaviour
- `POST /api/video/analyze`
  - Multipart: `video` file + `cow_id`
  - Returns zone occupancy seconds, visits count, activity index, tracking confidence.

## 7. Explainable Health Anomalies
- `POST /api/anomalies/screen`
  - Executes herd screening across 7-day baselines and Isolation Forest.
- `GET /api/anomalies`
  - List anomaly alerts with priority and review status filters.
- `PUT /api/anomalies/<alert_id>/review`
  - Body: `{ review_status: 'RESOLVED'|'ACKNOWLEDGED'|'DISMISSED', vet_notes }`

## 8. Emergency SOS System
- `POST /api/emergencies/sos`
  - Body: `{ cow_id, emergency_type, description, location_facility?, location_pen? }`
  - Dispatches persistent incident record, in-app alerts, email & SMS triggers.
- `GET /api/emergencies`
  - List incidents (scoped for owners to their cattle).
- `GET /api/emergencies/<id>`
  - Detail view with notification attempt history and status audit trail.
- `POST /api/emergencies/<id>/acknowledge`
  - Body: `{ notes? }`
- `POST /api/emergencies/<id>/resolve`
  - Body: `{ resolution_notes }`
- `POST /api/emergencies/<id>/cancel`
  - Body: `{ reason }`
- `POST /api/emergencies/escalate`
  - Autonomous escalation engine cycle.

## 9. Dashboard & Telemetry
- `GET /api/dashboard/stats`
  - Real database counts: registered cows, monitored today, deviations, active emergencies.
- `GET /api/dashboard/charts`
  - Live charts: BCS distribution, weight ranges, 7-day intake trends.
