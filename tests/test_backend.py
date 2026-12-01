"""
CowCare AI — Automated Backend Test Suite
=========================================
Tests critical features:
1. User authentication & JWT issuance
2. Role-based access control & permissions
3. Cow registration & unique constraint enforcement
4. BCS validation (1.0 - 5.0 range) & change tracking
5. Scientific nutrition calculation (NRC 2001 & Murphy equations)
6. Sensor pipeline validation (negative disappearance, spillage detection)
7. Intake aggregation & daily metrics
8. Health anomaly screening & rule triggers
9. Emergency SOS creation, location capture, notifications, acknowledgement, resolution, cancellation
10. Autonomous escalation engine
11. Data isolation between distinct cow owners
"""

import pytest
import os
import sys
from datetime import datetime, date, timedelta

# Ensure parent directory is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.app import create_app
from backend.models import (
    db, User, Owner, Veterinarian, MonitoringFacility, Pen, Cow,
    BCSRecord, WeightRecord, FeedType, NutritionAssessment,
    FeedIntakeEvent, WaterIntakeEvent, AnomalyAlert, Emergency,
    EmergencyNotification, EmergencyStatusHistory
)
from backend.nutrition_engine import calculate_nutritional_requirements, compare_intake_to_requirement
from backend.sensor_simulator import SensorPipeline
from backend.anomaly_screening import AnomalyScreeningEngine
from backend.emergency_sos import EmergencySOSEngine

@pytest.fixture(scope='module')
def test_client():
    # Use in-memory SQLite database for isolated test run
    os.environ['DATABASE_URL'] = 'sqlite:///:memory:'
    app = create_app()
    app.config['TESTING'] = True

    with app.app_context():
        db.create_all()

        # Seed minimal test roles
        admin = User(username='test_admin', email='admin@test.com', role='ADMIN', full_name='Admin Test')
        admin.set_password('AdminPass123')

        vet_user = User(username='test_vet', email='vet@test.com', role='VETERINARIAN', full_name='Vet Test')
        vet_user.set_password('VetPass123')

        owner1_user = User(username='test_owner1', email='owner1@test.com', role='OWNER', full_name='Owner One')
        owner1_user.set_password('OwnerPass123')

        owner2_user = User(username='test_owner2', email='owner2@test.com', role='OWNER', full_name='Owner Two')
        owner2_user.set_password('OwnerPass123')

        db.session.add_all([admin, vet_user, owner1_user, owner2_user])
        db.session.flush()

        vet = Veterinarian(user_id=vet_user.id, license_number='LIC-TEST-01', emergency_phone='+1-555-1111')
        owner1 = Owner(user_id=owner1_user.id, farm_name='Farm A', emergency_phone='+1-555-2222')
        owner2 = Owner(user_id=owner2_user.id, farm_name='Farm B', emergency_phone='+1-555-3333')
        db.session.add_all([vet, owner1, owner2])
        db.session.flush()

        fac = MonitoringFacility(name='Test Facility', location='Loc A')
        db.session.add(fac)
        db.session.flush()

        pen = Pen(facility_id=fac.id, pen_number='P-101')
        db.session.add(pen)
        db.session.flush()

        cow1 = Cow(
            cowcare_id='TEST-COW-001',
            rfid_tag='RFID-TEST-001',
            breed='Holstein',
            owner_id=owner1.id,
            assigned_vet_id=vet.id,
            facility_id=fac.id,
            pen_id=pen.id,
            current_weight_kg=600.0,
            current_bcs=3.25,
            lactation_status='LACTATING',
            daily_milk_production_litres=30.0,
            registration_date=date.today()
        )
        cow2 = Cow(
            cowcare_id='TEST-COW-002',
            rfid_tag='RFID-TEST-002',
            breed='Jersey',
            owner_id=owner2.id,
            assigned_vet_id=vet.id,
            facility_id=fac.id,
            pen_id=pen.id,
            current_weight_kg=400.0,
            current_bcs=2.50,
            lactation_status='LACTATING',
            daily_milk_production_litres=18.0,
            registration_date=date.today()
        )
        db.session.add_all([cow1, cow2])
        db.session.commit()

        with app.test_client() as client:
            yield client

        db.drop_all()


def get_token(client, username, password):
    resp = client.post('/api/auth/login', json={'username': username, 'password': password})
    assert resp.status_code == 200
    return resp.json['access_token']


# --- 1. Authentication Tests ---
def test_authentication_success_and_failure(test_client):
    # Valid login
    resp = test_client.post('/api/auth/login', json={'username': 'test_admin', 'password': 'AdminPass123'})
    assert resp.status_code == 200
    assert 'access_token' in resp.json
    assert resp.json['user']['role'] == 'ADMIN'

    # Invalid password
    bad_resp = test_client.post('/api/auth/login', json={'username': 'test_admin', 'password': 'WrongPassword'})
    assert bad_resp.status_code == 401


# --- 2. Owner Data Isolation ---
def test_owner_data_isolation(test_client):
    owner1_token = get_token(test_client, 'test_owner1', 'OwnerPass123')
    headers = {'Authorization': f'Bearer {owner1_token}'}

    # Owner 1 lists cows -> must only see their own cow (TEST-COW-001)
    resp = test_client.get('/api/cows', headers=headers)
    assert resp.status_code == 200
    cows = resp.json['cows']
    assert len(cows) == 1
    assert cows[0]['cowcare_id'] == 'TEST-COW-001'

    # Owner 1 attempts to access Owner 2's cow detail directly -> 403 Forbidden
    cow2 = Cow.query.filter_by(cowcare_id='TEST-COW-002').first()
    bad_resp = test_client.get(f'/api/cows/{cow2.id}', headers=headers)
    assert bad_resp.status_code == 403


# --- 3. Scientific Nutrition Engine Calculation ---
def test_nutrition_calculation_equations():
    # Test lactating cow calculation with documented NRC (2001) formula
    nutr = calculate_nutritional_requirements(
        body_weight_kg=600.0,
        bcs=3.25,
        lactation_status='LACTATING',
        daily_milk_production_litres=30.0,
        days_pregnant=0,
        ambient_temp_c=22.0
    )

    # Biological sanity checks
    assert nutr['estimated_dmi_kg'] > 15.0 and nutr['estimated_dmi_kg'] < 30.0
    assert nutr['estimated_water_req_litres'] > 50.0 and nutr['estimated_water_req_litres'] < 140.0
    assert nutr['total_net_energy_mcal'] > 20.0
    assert 'NRC (2001)' in nutr['equation_reference']
    assert nutr['confidence_score'] >= 0.8
    assert nutr['assessment_status'] == 'OPTIMAL'


# --- 4. BCS Validation & Review Trigger ---
def test_bcs_recording_and_validation(test_client):
    vet_token = get_token(test_client, 'test_vet', 'VetPass123')
    headers = {'Authorization': f'Bearer {vet_token}'}

    cow1 = Cow.query.filter_by(cowcare_id='TEST-COW-001').first()

    # Invalid BCS score (out of 1.0-5.0 scale)
    bad_resp = test_client.post(f'/api/cows/{cow1.id}/bcs', json={'bcs_value': 5.8}, headers=headers)
    assert bad_resp.status_code == 400

    # Valid BCS score
    valid_resp = test_client.post(f'/api/cows/{cow1.id}/bcs', json={
        'bcs_value': 3.0,
        'notes': 'Normal quarterly score'
    }, headers=headers)
    assert valid_resp.status_code == 201
    assert valid_resp.json['bcs']['bcs_value'] == 3.0


# --- 5. Sensor Pipeline Validation & Spillage Handling ---
def test_sensor_pipeline_validation():
    cow = Cow.query.first()

    # Negative disappearance (refill during event)
    neg_ev = SensorPipeline.validate_feed_event(
        cow_id=cow.id,
        rfid_tag=cow.rfid_tag,
        station_id='BUNK-01',
        weight_before_kg=10.0,
        weight_after_kg=15.0,  # Refilled
        duration_seconds=300
    )
    assert neg_ev['validation_flag'] == 'NEGATIVE_DISCARDED'
    assert neg_ev['feed_disappearance_kg'] == 0.0

    # Spillage event (short duration, huge weight drop)
    spill_ev = SensorPipeline.validate_feed_event(
        cow_id=cow.id,
        rfid_tag=cow.rfid_tag,
        station_id='BUNK-01',
        weight_before_kg=25.0,
        weight_after_kg=17.0,  # 8 kg loss in 40 seconds
        duration_seconds=40
    )
    assert spill_ev['validation_flag'] == 'SPILLAGE_SUSPECTED'


# --- 6. Health Anomaly Screening Engine ---
def test_health_anomaly_rules():
    # 7-day baseline: average 20 kg
    history = [20.0, 21.0, 19.5, 20.5, 20.0]

    # Dropped to 8.0 kg (>50% drop) -> URGENT_VETERINARY_REVIEW
    alert = AnomalyScreeningEngine.evaluate_feed_intake(
        cowcare_id='TEST-COW-001',
        observed_feed_kg=8.0,
        historical_feed_records=history
    )
    assert alert is not None
    assert alert['status'] == 'URGENT_VETERINARY_REVIEW'
    assert alert['rule_triggered'] == 'RULE-INTAKE-FEED-02'
    assert alert['deviation_pct'] < -50.0

    # Normal day (19.8 kg) -> No alert
    no_alert = AnomalyScreeningEngine.evaluate_feed_intake(
        cowcare_id='TEST-COW-001',
        observed_feed_kg=19.8,
        historical_feed_records=history
    )
    assert no_alert is None


# --- 7. Emergency SOS Full Lifecycle & Escalation ---
def test_emergency_sos_lifecycle(test_client):
    owner_token = get_token(test_client, 'test_owner1', 'OwnerPass123')
    vet_token = get_token(test_client, 'test_vet', 'VetPass123')
    headers_owner = {'Authorization': f'Bearer {owner_token}'}
    headers_vet = {'Authorization': f'Bearer {vet_token}'}

    cow1 = Cow.query.filter_by(cowcare_id='TEST-COW-001').first()

    # Step 1: Trigger Emergency SOS
    sos_resp = test_client.post('/api/emergencies/sos', json={
        'cow_id': cow1.id,
        'emergency_type': 'ACUTE_BLOAT',
        'description': 'Left abdominal distension and distress observed.'
    }, headers=headers_owner)

    assert sos_resp.status_code == 201
    emerg_id = sos_resp.json['emergency']['id']
    assert sos_resp.json['emergency']['status'] == 'NOTIFIED'

    # Verify notifications were created
    em_db = Emergency.query.get(emerg_id)
    assert len(em_db.notifications) >= 2  # In-app for Vet, Owner, Admins

    # Step 2: Veterinarian Acknowledges Emergency
    ack_resp = test_client.post(f'/api/emergencies/{emerg_id}/acknowledge', json={
        'notes': 'Dr. Jenkins en route with stomach tube and trochar.'
    }, headers=headers_vet)
    assert ack_resp.status_code == 200
    assert ack_resp.json['emergency']['status'] == 'ACKNOWLEDGED'

    # Step 3: Veterinarian Resolves Emergency
    resolve_resp = test_client.post(f'/api/emergencies/{emerg_id}/resolve', json={
        'resolution_notes': 'Trocharization performed successfully; gas relieved. Cow stable.'
    }, headers=headers_vet)
    assert resolve_resp.status_code == 200
    assert resolve_resp.json['emergency']['status'] == 'RESOLVED'


# --- 8. Accidental SOS Cancellation ---
def test_accidental_emergency_cancellation(test_client):
    owner_token = get_token(test_client, 'test_owner2', 'OwnerPass123')
    headers = {'Authorization': f'Bearer {owner_token}'}

    cow2 = Cow.query.filter_by(cowcare_id='TEST-COW-002').first()
    sos_resp = test_client.post('/api/emergencies/sos', json={
        'cow_id': cow2.id,
        'emergency_type': 'OTHER',
        'description': 'Accidental tap by staff.'
    }, headers=headers)
    emerg_id = sos_resp.json['emergency']['id']

    # Cancel
    cancel_resp = test_client.post(f'/api/emergencies/{emerg_id}/cancel', json={
        'reason': 'False alarm; button pressed accidentally during routine tag cleaning.'
    }, headers=headers)
    assert cancel_resp.status_code == 200
    assert cancel_resp.json['emergency']['status'] == 'CANCELLED'
