"""
CowCare AI — Database Seeding Script
====================================
Initializes database tables and populates realistic livestock demonstration data.
Creates sample users for all 4 roles:
- ADMIN: admin / Admin@123
- VETERINARIAN: dr.sarah / Vet@123
- COW OWNER: john_farmer / Owner@123
- COW OWNER 2: emma_pastures / Owner@123
- MONITORING STAFF: mike_staff / Staff@123
"""

import sys
import os
from datetime import datetime, date, timedelta

# Ensure parent directory is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.app import create_app
from backend.models import (
    db, User, Owner, Veterinarian, MonitoringFacility, Pen, Cow,
    BCSRecord, WeightRecord, FeedType, NutritionAssessment,
    FeedIntakeEvent, WaterIntakeEvent, BehaviouralObservation,
    AnomalyAlert, Emergency, EmergencyNotification, NotificationAttempt,
    EmergencyStatusHistory, VeterinaryConsultation, VaccinationRecord,
    Appointment, AuditLog
)
from backend.nutrition_engine import calculate_nutritional_requirements
from backend.sensor_simulator import generate_simulated_readings_for_cow
from backend.emergency_sos import EmergencySOSEngine

def seed_all():
    app = create_app()
    with app.app_context():
        print("Creating all tables in database...")
        db.create_all()

        # Check if already seeded
        if User.query.filter_by(username='admin').first():
            print("Database already contains seed data. Skipping re-seed.")
            return

        print("Seeding Users and Profiles...")
        # 1. Admin
        admin = User(
            username='admin',
            email='admin@cowcare.ai',
            role='ADMIN',
            full_name='Dr. Marcus Vance (Admin)',
            phone='+1-800-555-0100',
            is_active=True
        )
        admin.set_password('Admin@123')
        db.session.add(admin)

        # 2. Veterinarian
        vet_user = User(
            username='dr.sarah',
            email='sarah.jenkins@cowcare.ai',
            role='VETERINARIAN',
            full_name='Dr. Sarah Jenkins, DVM',
            phone='+1-555-0144',
            is_active=True
        )
        vet_user.set_password('Vet@123')
        db.session.add(vet_user)
        db.session.flush()

        vet_profile = Veterinarian(
            user_id=vet_user.id,
            license_number='DVM-2024-8841',
            clinic_name='Highland Bovine Veterinary Hospital',
            specialization='Bovine Internal Medicine & Herd Health',
            emergency_phone='+1-555-0144',
            is_available=True
        )
        db.session.add(vet_profile)

        # 3. Owner 1 (John Miller)
        owner1_user = User(
            username='john_farmer',
            email='john@greenvalleydairy.com',
            role='OWNER',
            full_name='John Miller',
            phone='+1-555-0199',
            is_active=True
        )
        owner1_user.set_password('Owner@123')
        db.session.add(owner1_user)
        db.session.flush()

        owner1_profile = Owner(
            user_id=owner1_user.id,
            farm_name='Green Valley Dairy Farm',
            address='442 Meadow Lane, Ridgefield County',
            emergency_phone='+1-555-0199',
            notes='Certified organic milk producer with 120 head dairy herd.'
        )
        db.session.add(owner1_profile)

        # 4. Owner 2 (Emma Watson)
        owner2_user = User(
            username='emma_pastures',
            email='emma@highlandpastures.org',
            role='OWNER',
            full_name='Emma Watson',
            phone='+1-555-0188',
            is_active=True
        )
        owner2_user.set_password('Owner@123')
        db.session.add(owner2_user)
        db.session.flush()

        owner2_profile = Owner(
            user_id=owner2_user.id,
            farm_name='Highland Pastures Dairy Co.',
            address='788 Hilltop Road, Brookfield',
            emergency_phone='+1-555-0188',
            notes='Pasture-raised herd, automated milking system.'
        )
        db.session.add(owner2_profile)

        # 5. Monitoring Staff
        staff_user = User(
            username='mike_staff',
            email='mike.larson@cowcare.ai',
            role='MONITORING_STAFF',
            full_name='Mike Larson',
            phone='+1-555-0177',
            is_active=True
        )
        staff_user.set_password('Staff@123')
        db.session.add(staff_user)

        # Facilities and Pens
        print("Seeding Facilities and Pens...")
        fac1 = MonitoringFacility(
            name='Central Livestock Health Center',
            location='Facility Alpha, Pen complex 1-4',
            contact_person='Mike Larson',
            contact_phone='+1-555-0177'
        )
        fac2 = MonitoringFacility(
            name='West Pasture Quarantine & Care Station',
            location='Facility Beta, Isolation Bunks',
            contact_person='Elena Rostova',
            contact_phone='+1-555-0166'
        )
        db.session.add_all([fac1, fac2])
        db.session.flush()

        pen1 = Pen(facility_id=fac1.id, pen_number='Pen 1A (Lactating)', capacity=15, notes='Equipped with RFID smart feeders.')
        pen2 = Pen(facility_id=fac1.id, pen_number='Pen 1B (Fresh Cows)', capacity=10, notes='High observation station.')
        pen3 = Pen(facility_id=fac2.id, pen_number='Pen 2A (Quarantine)', capacity=8, notes='Specialized veterinary observation.')
        db.session.add_all([pen1, pen2, pen3])
        db.session.flush()

        # Feed Types
        print("Seeding Feed Types...")
        ft1 = FeedType(name='Corn Silage High-Yield TMR', category='TMR', dry_matter_pct=48.0, crude_protein_pct=16.5, net_energy_nel_mcal_kg=1.68, description='Standard total mixed ration for high lactation group.')
        ft2 = FeedType(name='Alfalfa Haylage Ration', category='SILAGE', dry_matter_pct=52.0, crude_protein_pct=19.2, net_energy_nel_mcal_kg=1.58, description='Legume forage rich in calcium and crude protein.')
        ft3 = FeedType(name='Dry Cow Pre-Partum Blend', category='ROUGHAGE', dry_matter_pct=86.0, crude_protein_pct=13.0, net_energy_nel_mcal_kg=1.35, description='Controlled energy ration for dry cow maintenance.')
        db.session.add_all([ft1, ft2, ft3])
        db.session.flush()

        # Cows Registry
        print("Seeding Cow Registry & Digital Health Passports...")
        cow_data = [
            {
                'cowcare_id': 'COW-2026-001',
                'rfid_tag': 'RFID-982000412301',
                'ear_tag': 'EAR-001-NL',
                'name': 'Bella',
                'photo_url': 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=500&auto=format&fit=crop&q=60',
                'breed': 'Holstein Friesian',
                'date_of_birth': date(2022, 4, 15),
                'estimated_age_months': 48,
                'sex': 'FEMALE',
                'owner_id': owner1_profile.id,
                'assigned_vet_id': vet_profile.id,
                'facility_id': fac1.id,
                'pen_id': pen1.id,
                'current_weight_kg': 635.0,
                'current_bcs': 3.25,
                'pregnancy_status': 'NOT_PREGNANT',
                'days_pregnant': 0,
                'lactation_status': 'LACTATING',
                'lactation_stage': 'MID',
                'daily_milk_production_litres': 32.5,
                'existing_conditions': 'Mild subclinical lameness in left hind claw resolved 4 months ago.',
                'vaccination_summary': 'BVDV, IBR, Leptospirosis 5-way current (Up to date)',
                'allergies': 'None documented',
                'status': 'ACTIVE',
                'registration_date': date(2025, 11, 10)
            },
            {
                'cowcare_id': 'COW-2026-002',
                'rfid_tag': 'RFID-982000412302',
                'ear_tag': 'EAR-002-JS',
                'name': 'Daisy',
                'photo_url': 'https://images.unsplash.com/photo-1527153857715-3908f2ae5e81?w=500&auto=format&fit=crop&q=60',
                'breed': 'Jersey',
                'date_of_birth': date(2023, 2, 20),
                'estimated_age_months': 38,
                'sex': 'FEMALE',
                'owner_id': owner1_profile.id,
                'assigned_vet_id': vet_profile.id,
                'facility_id': fac1.id,
                'pen_id': pen2.id,
                'current_weight_kg': 420.0,
                'current_bcs': 2.75,
                'pregnancy_status': 'NOT_PREGNANT',
                'days_pregnant': 0,
                'lactation_status': 'LACTATING',
                'lactation_stage': 'EARLY',
                'daily_milk_production_litres': 24.0,
                'existing_conditions': 'Fresh calved 28 days ago; energy balance monitoring underway.',
                'vaccination_summary': 'Clostridial 8-way, Bovine Rotavirus booster administered.',
                'allergies': 'None',
                'status': 'ACTIVE',
                'registration_date': date(2025, 12, 1)
            },
            {
                'cowcare_id': 'COW-2026-003',
                'rfid_tag': 'RFID-982000412303',
                'ear_tag': 'EAR-003-BS',
                'name': 'Molly',
                'photo_url': 'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=500&auto=format&fit=crop&q=60',
                'breed': 'Brown Swiss',
                'date_of_birth': date(2021, 9, 10),
                'estimated_age_months': 54,
                'sex': 'FEMALE',
                'owner_id': owner1_profile.id,
                'assigned_vet_id': vet_profile.id,
                'facility_id': fac1.id,
                'pen_id': pen1.id,
                'current_weight_kg': 690.0,
                'current_bcs': 3.50,
                'pregnancy_status': 'PREGNANT',
                'days_pregnant': 215,
                'lactation_status': 'DRY',
                'lactation_stage': 'DRY',
                'daily_milk_production_litres': 0.0,
                'existing_conditions': 'Far-off dry cow; pre-partum calcium monitoring recommended.',
                'vaccination_summary': 'Scourguard 4KC, E. coli mastitis vaccine.',
                'allergies': 'None',
                'status': 'ACTIVE',
                'registration_date': date(2025, 10, 15)
            },
            {
                'cowcare_id': 'COW-2026-004',
                'rfid_tag': 'RFID-982000412304',
                'ear_tag': 'EAR-004-AY',
                'name': 'Ruby',
                'photo_url': 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=500&auto=format&fit=crop&q=60',
                'breed': 'Ayrshire',
                'date_of_birth': date(2022, 11, 5),
                'estimated_age_months': 41,
                'sex': 'FEMALE',
                'owner_id': owner2_profile.id,
                'assigned_vet_id': vet_profile.id,
                'facility_id': fac2.id,
                'pen_id': pen3.id,
                'current_weight_kg': 490.0,
                'current_bcs': 2.25,
                'pregnancy_status': 'NOT_PREGNANT',
                'days_pregnant': 0,
                'lactation_status': 'LACTATING',
                'lactation_stage': 'MID',
                'daily_milk_production_litres': 19.5,
                'existing_conditions': 'Underconditioned (BCS 2.25). Nutritional deficit alert active.',
                'vaccination_summary': 'Annual core bovines up to date.',
                'allergies': 'None',
                'status': 'QUARANTINE',
                'registration_date': date(2026, 1, 10)
            },
            {
                'cowcare_id': 'COW-2026-005',
                'rfid_tag': 'RFID-982000412305',
                'ear_tag': 'EAR-005-GN',
                'name': 'Buttercup',
                'photo_url': 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=500&auto=format&fit=crop&q=60',
                'breed': 'Guernsey',
                'date_of_birth': date(2023, 5, 14),
                'estimated_age_months': 35,
                'sex': 'FEMALE',
                'owner_id': owner2_profile.id,
                'assigned_vet_id': vet_profile.id,
                'facility_id': fac1.id,
                'pen_id': pen1.id,
                'current_weight_kg': 480.0,
                'current_bcs': 3.00,
                'pregnancy_status': 'PREGNANT',
                'days_pregnant': 120,
                'lactation_status': 'LACTATING',
                'lactation_stage': 'MID',
                'daily_milk_production_litres': 27.0,
                'existing_conditions': 'Healthy pregnancy progression.',
                'vaccination_summary': 'Up to date.',
                'allergies': 'None',
                'status': 'ACTIVE',
                'registration_date': date(2026, 1, 20)
            }
        ]

        created_cows = []
        for cd in cow_data:
            c = Cow(**cd)
            db.session.add(c)
            db.session.flush()
            created_cows.append(c)

            # Historical BCS records (3 records each)
            dates = [date.today() - timedelta(days=60), date.today() - timedelta(days=30), date.today()]
            scores = [
                max(2.0, c.current_bcs + 0.25),
                max(2.0, c.current_bcs + 0.10),
                c.current_bcs
            ]
            for idx in range(3):
                b_rec = BCSRecord(
                    cow_id=c.id,
                    bcs_value=scores[idx],
                    assessment_date=dates[idx],
                    assessor_id=vet_user.id,
                    assessor_name=vet_user.full_name,
                    previous_bcs=scores[idx-1] if idx > 0 else None,
                    bcs_change=round(scores[idx] - scores[idx-1], 2) if idx > 0 else 0.0,
                    flag_review_required=(scores[idx] < 2.5),
                    notes=f"Clinical observation score {scores[idx]} on 5-point scale."
                )
                db.session.add(b_rec)

            # Historical weight records
            wts = [c.current_weight_kg - 15.0, c.current_weight_kg - 5.0, c.current_weight_kg]
            for idx in range(3):
                w_rec = WeightRecord(
                    cow_id=c.id,
                    weight_kg=wts[idx],
                    recorded_date=dates[idx],
                    recorded_by_id=staff_user.id,
                    notes=f"Livestock walk-over digital scale reading."
                )
                db.session.add(w_rec)

            # Scientific Nutrition Assessment
            nutr = calculate_nutritional_requirements(
                body_weight_kg=c.current_weight_kg,
                bcs=c.current_bcs,
                lactation_status=c.lactation_status,
                daily_milk_production_litres=c.daily_milk_production_litres,
                days_pregnant=c.days_pregnant,
                ambient_temp_c=21.5
            )
            na = NutritionAssessment(
                cow_id=c.id,
                assessment_date=date.today(),
                body_weight_kg=c.current_weight_kg,
                bcs=c.current_bcs,
                milk_yield_kg=nutr['milk_yield_kg'],
                days_in_milk=nutr['days_in_milk'],
                ambient_temp_c=nutr['ambient_temp_c'],
                estimated_dmi_kg=nutr['estimated_dmi_kg'],
                net_energy_maint_mcal=nutr['net_energy_maint_mcal'],
                net_energy_lact_mcal=nutr['net_energy_lact_mcal'],
                total_net_energy_mcal=nutr['total_net_energy_mcal'],
                crude_protein_req_g=nutr['crude_protein_req_g'],
                estimated_water_req_litres=nutr['estimated_water_req_litres'],
                equation_reference=nutr['equation_reference'],
                assumptions_notes=nutr['assumptions_notes'],
                assessment_status=nutr['assessment_status'],
                confidence_score=nutr['confidence_score']
            )
            db.session.add(na)

            # Vaccination record
            vax = VaccinationRecord(
                cow_id=c.id,
                vaccine_name='Bovi-Shield Gold FP 5 L5',
                administered_date=date.today() - timedelta(days=90),
                next_due_date=date.today() + timedelta(days=275),
                administered_by=vet_user.full_name,
                batch_number='BSG-2025-901',
                notes='Standard annual booster administered without adverse reaction.'
            )
            db.session.add(vax)

            # Simulated Sensor Data (Feeding & Water over past 7 days)
            generate_simulated_readings_for_cow(c, days_back=7)

        # 6. Seed Specific Health Anomaly Alert (for COW-2026-004)
        c4 = created_cows[3]
        alert_c4 = AnomalyAlert(
            cow_id=c4.id,
            cowcare_id=c4.cowcare_id,
            observation_timestamp=datetime.utcnow() - timedelta(hours=8),
            triggering_metric='FEED_INTAKE_ACUTE_DEFICIT',
            baseline_value=17.50,
            observed_value=8.20,
            deviation_pct=-53.1,
            rule_triggered='RULE-INTAKE-FEED-02',
            rule_description='Feed disappearance is >50% below individual 7-day baseline. Severe anorexia/off-feed event.',
            data_quality_info='Sensor data quality: VALID. RFID bunk events verified.',
            recommended_action='Urgent physical exam: Assess ruminal motility, check for displaced abomasum or subclinical mastitis.',
            assigned_vet_id=vet_profile.id,
            status='URGENT_VETERINARY_REVIEW',
            review_status='OPEN'
        )
        db.session.add(alert_c4)

        # 7. Seed Active Emergency SOS (for COW-2026-002)
        c2 = created_cows[1]
        print("Seeding Emergency SOS for demonstration...")
        em = EmergencySOSEngine.trigger_sos(
            cow_id=c2.id,
            triggered_by_user_id=owner1_user.id,
            emergency_type='RESPIRATORY_DISTRESS',
            description='Severe rapid breathing, foaming at mouth, and lying down unable to rise in pen 1B.',
            location_facility_override=fac1.name,
            location_pen_override=pen2.pen_number
        )

        # 8. Seed Veterinary Consultation
        c1 = created_cows[0]
        consult = VeterinaryConsultation(
            cow_id=c1.id,
            vet_id=vet_profile.id,
            consultation_date=datetime.utcnow() - timedelta(days=12),
            symptoms_observed='Routine postpartum health audit.',
            clinical_findings='Heart rate 68 bpm, respiratory rate 24 bpm, rumen motility 3 contractions / 2 minutes. Normal.',
            preliminary_assessment='Normal mid-lactation status.',
            treatment_plan='Continue standard TMR nutrition plan.',
            follow_up_date=date.today() + timedelta(days=45),
            notes='Body condition is optimal at 3.25.'
        )
        db.session.add(consult)

        # 9. Seed Appointments
        appt1 = Appointment(
            cow_id=c4.id,
            requested_by_user_id=owner2_user.id,
            vet_id=vet_profile.id,
            appointment_date=datetime.utcnow() + timedelta(days=2, hours=10),
            reason='Follow-up on BCS loss and low feed intake assessment.',
            status='CONFIRMED',
            notes='Dr. Jenkins confirmed on-site pen visit.'
        )
        db.session.add(appt1)

        db.session.commit()
        print("DATABASE SEEDING COMPLETED SUCCESSFULLY!")
        print("--------------------------------------------------")
        print("Sample Accounts Available:")
        print("Admin:        username='admin',         password='Admin@123'")
        print("Veterinarian: username='dr.sarah',      password='Vet@123'")
        print("Cow Owner:    username='john_farmer',   password='Owner@123'")
        print("Cow Owner 2:  username='emma_pastures', password='Owner@123'")
        print("Staff:        username='mike_staff',    password='Staff@123'")
        print("--------------------------------------------------")

if __name__ == '__main__':
    seed_all()
