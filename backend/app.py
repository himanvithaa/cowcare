"""
CowCare AI — Main Backend Application
=====================================
RESTful API for livestock health, nutrition, and emergency SOS monitoring.
"""

import os
import sys
import io
import csv
from datetime import datetime, date, timedelta

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from flask import Flask, request, jsonify, make_response, send_file
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required,
    get_jwt_identity, get_jwt
)
from dotenv import load_dotenv

# Load environment configuration
load_dotenv()

from backend.models import (
    db, User, Owner, Veterinarian, MonitoringFacility, Pen, Cow,
    BCSRecord, WeightRecord, FeedType, NutritionAssessment,
    FeedIntakeEvent, WaterIntakeEvent, BehaviouralObservation,
    AnomalyAlert, Emergency, EmergencyNotification, NotificationAttempt,
    EmergencyStatusHistory, VeterinaryConsultation, VaccinationRecord,
    Appointment, AuditLog
)
from backend.nutrition_engine import calculate_nutritional_requirements, compare_intake_to_requirement
from backend.sensor_simulator import SensorPipeline, generate_simulated_readings_for_cow
from backend.anomaly_screening import AnomalyScreeningEngine
from backend.emergency_sos import EmergencySOSEngine
from ai.video_analyzer import VideoAnalyzer, create_sample_synthetic_video

def create_app():
    app = Flask(__name__)

    # Configure Database Connection
    db_url = os.getenv('DATABASE_URL')
    if not db_url:
        db_user = os.getenv('DB_USER', 'cowcare_user')
        db_pass = os.getenv('DB_PASSWORD', 'cowcare_pass')
        db_host = os.getenv('DB_HOST', 'localhost')
        db_port = os.getenv('DB_PORT', '3306')
        db_name = os.getenv('DB_NAME', 'cowcare_db')
        mysql_url = f"mysql+pymysql://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}"
        
        # Test connection or fallback safely to SQLite
        try:
            import pymysql
            conn = pymysql.connect(host=db_host, user=db_user, password=db_pass, port=int(db_port), connect_timeout=1)
            conn.close()
            db_url = mysql_url
        except Exception:
            db_url = "sqlite:///cowcare.db"

    app.config['SQLALCHEMY_DATABASE_URI'] = db_url
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'cowcare-jwt-secret-key-2026')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES_HOURS', 24)))

    CORS(app, resources={r"/api/*": {"origins": "*"}})
    jwt = JWTManager(app)
    db.init_app(app)

    # -------------------------------------------------------------
    # Helper Decorators & Utilities
    # -------------------------------------------------------------
    def get_current_user():
        identity = get_jwt_identity()
        if not identity:
            return None
        return User.query.get(int(identity))

    def require_roles(allowed_roles):
        def decorator(fn):
            @jwt_required()
            def wrapper(*args, **kwargs):
                user = get_current_user()
                if not user or not user.is_active:
                    return jsonify({'error': 'Unauthorized or inactive user.'}), 401
                if user.role not in allowed_roles:
                    return jsonify({'error': f"Access forbidden. Requires one of roles: {', '.join(allowed_roles)}"}), 403
                return fn(*args, **kwargs)
            wrapper.__name__ = fn.__name__
            return wrapper
        return decorator

    # -------------------------------------------------------------
    # Authentication Endpoints
    # -------------------------------------------------------------
    @app.route('/api/auth/register', methods=['POST'])
    def register():
        data = request.get_json() or {}
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        full_name = data.get('full_name')
        role = data.get('role', 'OWNER').upper()
        phone = data.get('phone')

        if not username or not email or not password or not full_name:
            return jsonify({'error': 'Username, email, password, and full name are required.'}), 400

        if role not in ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF']:
            return jsonify({'error': 'Invalid role specified.'}), 400

        if User.query.filter((User.username == username) | (User.email == email)).first():
            return jsonify({'error': 'Username or email already exists.'}), 409

        user = User(
            username=username,
            email=email,
            role=role,
            full_name=full_name,
            phone=phone,
            is_active=True
        )
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        # Create associated role profiles
        if role == 'OWNER':
            owner = Owner(
                user_id=user.id,
                farm_name=data.get('farm_name', f"{full_name}'s Farm"),
                address=data.get('address', 'Rural Route 1'),
                emergency_phone=phone or '+1-555-0199',
                notes=data.get('notes')
            )
            db.session.add(owner)
        elif role == 'VETERINARIAN':
            vet = Veterinarian(
                user_id=user.id,
                license_number=data.get('license_number', f"VET-LIC-{user.id:04d}"),
                clinic_name=data.get('clinic_name', 'Livestock Health Partners'),
                specialization=data.get('specialization', 'Bovine Internal Medicine'),
                emergency_phone=phone or '+1-555-0144'
            )
            db.session.add(vet)

        db.session.commit()
        return jsonify({'message': 'User registered successfully.', 'user': user.to_dict()}), 201

    @app.route('/api/auth/login', methods=['POST'])
    def login():
        data = request.get_json() or {}
        login_input = data.get('username') or data.get('email')
        password = data.get('password')

        if not login_input or not password:
            return jsonify({'error': 'Please provide username/email and password.'}), 400

        user = User.query.filter(
            (User.username == login_input) | (User.email == login_input)
        ).first()

        if not user or not user.check_password(password):
            return jsonify({'error': 'Invalid username or password.'}), 401

        if not user.is_active:
            return jsonify({'error': 'Account has been deactivated.'}), 403

        token = create_access_token(
            identity=str(user.id),
            additional_claims={'role': user.role, 'username': user.username}
        )
        return jsonify({
            'access_token': token,
            'user': user.to_dict()
        }), 200

    @app.route('/api/auth/me', methods=['GET'])
    @jwt_required()
    def get_me():
        user = get_current_user()
        if not user:
            return jsonify({'error': 'User not found.'}), 404
        return jsonify({'user': user.to_dict()}), 200

    # -------------------------------------------------------------
    # Cow Registry & Digital Health Passport
    # -------------------------------------------------------------
    @app.route('/api/cows', methods=['GET'])
    @jwt_required()
    def list_cows():
        user = get_current_user()
        query = Cow.query

        # Enforce role-based data restriction: Owners only see their own cows!
        if user.role == 'OWNER':
            if not user.owner_profile:
                return jsonify({'cows': [], 'total': 0})
            query = query.filter_by(owner_id=user.owner_profile.id)

        # Veterinarians filter assigned cows if requested
        assigned_to_me = request.args.get('assigned_to_me', 'false').lower() == 'true'
        if user.role == 'VETERINARIAN' and assigned_to_me and user.vet_profile:
            query = query.filter_by(assigned_vet_id=user.vet_profile.id)

        # Filters
        search = request.args.get('search')
        if search:
            query = query.filter(
                (Cow.cowcare_id.ilike(f"%{search}%")) |
                (Cow.rfid_tag.ilike(f"%{search}%")) |
                (Cow.name.ilike(f"%{search}%")) |
                (Cow.breed.ilike(f"%{search}%"))
            )

        status = request.args.get('status')
        if status:
            query = query.filter_by(status=status)

        facility_id = request.args.get('facility_id')
        if facility_id:
            query = query.filter_by(facility_id=int(facility_id))

        total = query.count()
        cows = query.order_by(Cow.id.desc()).all()
        return jsonify({'cows': [c.to_dict() for c in cows], 'total': total}), 200

    @app.route('/api/cows', methods=['POST'])
    @jwt_required()
    def register_cow():
        user = get_current_user()
        if user.role not in ['ADMIN', 'MONITORING_STAFF']:
            return jsonify({'error': 'Only Admin or Monitoring Staff can register new cows.'}), 403

        data = request.get_json() or {}
        cowcare_id = data.get('cowcare_id')
        rfid_tag = data.get('rfid_tag')
        breed = data.get('breed')
        owner_id = data.get('owner_id')

        if not cowcare_id or not rfid_tag or not breed or not owner_id:
            return jsonify({'error': 'CowCare ID, RFID Tag, Breed, and Owner ID are required.'}), 400

        # Prevent duplicate identifiers
        if Cow.query.filter_by(cowcare_id=cowcare_id).first():
            return jsonify({'error': f"CowCare ID '{cowcare_id}' is already registered."}), 409
        if Cow.query.filter_by(rfid_tag=rfid_tag).first():
            return jsonify({'error': f"RFID Tag '{rfid_tag}' is already registered."}), 409

        owner = Owner.query.get(owner_id)
        if not owner:
            return jsonify({'error': 'Specified Owner does not exist.'}), 404

        cow = Cow(
            cowcare_id=cowcare_id,
            rfid_tag=rfid_tag,
            ear_tag=data.get('ear_tag'),
            name=data.get('name'),
            photo_url=data.get('photo_url', 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=500&auto=format&fit=crop&q=60'),
            breed=breed,
            date_of_birth=datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date() if data.get('date_of_birth') else None,
            estimated_age_months=data.get('estimated_age_months', 36),
            sex=data.get('sex', 'FEMALE'),
            owner_id=owner_id,
            assigned_vet_id=data.get('assigned_vet_id'),
            facility_id=data.get('facility_id'),
            pen_id=data.get('pen_id'),
            current_weight_kg=float(data.get('current_weight_kg', 450.0)),
            current_bcs=float(data.get('current_bcs', 3.0)),
            pregnancy_status=data.get('pregnancy_status', 'NOT_PREGNANT'),
            days_pregnant=int(data.get('days_pregnant', 0)),
            lactation_status=data.get('lactation_status', 'LACTATING'),
            lactation_stage=data.get('lactation_stage', 'MID'),
            daily_milk_production_litres=float(data.get('daily_milk_production_litres', 0.0)),
            existing_conditions=data.get('existing_conditions'),
            vaccination_summary=data.get('vaccination_summary'),
            allergies=data.get('allergies'),
            status=data.get('status', 'ACTIVE'),
            registration_date=date.today()
        )
        db.session.add(cow)
        db.session.flush()

        # Seed initial BCS record & Weight record
        bcs_rec = BCSRecord(
            cow_id=cow.id,
            bcs_value=cow.current_bcs,
            assessment_date=date.today(),
            assessor_id=user.id,
            assessor_name=user.full_name,
            notes="Baseline score at registration."
        )
        db.session.add(bcs_rec)

        wt_rec = WeightRecord(
            cow_id=cow.id,
            weight_kg=cow.current_weight_kg,
            recorded_date=date.today(),
            recorded_by_id=user.id,
            notes="Baseline weight at registration."
        )
        db.session.add(wt_rec)

        # Initial Nutrition Requirement calculation
        nutr = calculate_nutritional_requirements(
            body_weight_kg=cow.current_weight_kg,
            bcs=cow.current_bcs,
            lactation_status=cow.lactation_status,
            daily_milk_production_litres=cow.daily_milk_production_litres,
            days_pregnant=cow.days_pregnant
        )
        assessment = NutritionAssessment(
            cow_id=cow.id,
            assessment_date=date.today(),
            body_weight_kg=cow.current_weight_kg,
            bcs=cow.current_bcs,
            milk_yield_kg=nutr['milk_yield_kg'],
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
        db.session.add(assessment)

        # Audit
        db.session.add(AuditLog(
            user_id=user.id,
            action="COW_REGISTERED",
            entity_type="COW",
            entity_id=cow.id,
            details=f"Registered cow {cow.cowcare_id} (RFID: {cow.rfid_tag})"
        ))

        db.session.commit()
        return jsonify({'message': 'Cow registered successfully.', 'cow': cow.to_dict()}), 201

    @app.route('/api/cows/<int:cow_id>', methods=['GET'])
    @jwt_required()
    def get_cow_passport(cow_id):
        user = get_current_user()
        cow = Cow.query.get_or_404(cow_id)

        # Owner isolation check
        if user.role == 'OWNER' and (not user.owner_profile or cow.owner_id != user.owner_profile.id):
            return jsonify({'error': 'Unauthorized to view this cow.'}), 403

        # Digital Health Passport Full Bundle
        bcs_history = [b.to_dict() for b in cow.bcs_records.order_by(BCSRecord.assessment_date.desc()).all()]
        weight_history = [w.to_dict() for w in cow.weight_records.order_by(WeightRecord.recorded_date.desc()).all()]
        nutrition_history = [n.to_dict() for n in cow.nutrition_assessments.order_by(NutritionAssessment.assessment_date.desc()).all()]
        consultations = [c.to_dict() for c in cow.consultations.order_by(VeterinaryConsultation.consultation_date.desc()).all()]
        vaccinations = [v.to_dict() for v in cow.vaccinations.order_by(VaccinationRecord.administered_date.desc()).all()]
        alerts = [a.to_dict() for a in cow.anomaly_alerts.order_by(AnomalyAlert.observation_timestamp.desc()).all()]
        emergencies = [e.to_dict() for e in cow.emergencies.order_by(Emergency.timestamp.desc()).all()]

        return jsonify({
            'cow': cow.to_dict(),
            'bcs_history': bcs_history,
            'weight_history': weight_history,
            'nutrition_history': nutrition_history,
            'consultations': consultations,
            'vaccinations': vaccinations,
            'alerts': alerts,
            'emergencies': emergencies
        }), 200

    @app.route('/api/cows/<int:cow_id>', methods=['PUT'])
    @jwt_required()
    def update_cow(cow_id):
        user = get_current_user()
        cow = Cow.query.get_or_404(cow_id)

        # Only Admin, Staff, or Vet can update cow records
        if user.role not in ['ADMIN', 'MONITORING_STAFF', 'VETERINARIAN']:
            return jsonify({'error': 'Permission denied.'}), 403

        data = request.get_json() or {}
        for field in ['name', 'photo_url', 'breed', 'ear_tag', 'pregnancy_status', 'days_pregnant',
                      'lactation_status', 'lactation_stage', 'daily_milk_production_litres',
                      'existing_conditions', 'vaccination_summary', 'allergies', 'status',
                      'assigned_vet_id', 'facility_id', 'pen_id']:
            if field in data:
                setattr(cow, field, data[field])

        if 'current_weight_kg' in data:
            cow.current_weight_kg = float(data['current_weight_kg'])
        if 'current_bcs' in data:
            cow.current_bcs = float(data['current_bcs'])

        db.session.add(AuditLog(
            user_id=user.id,
            action="COW_UPDATED",
            entity_type="COW",
            entity_id=cow.id,
            details=f"Updated details for Cow {cow.cowcare_id}"
        ))

        db.session.commit()
        return jsonify({'message': 'Cow updated successfully.', 'cow': cow.to_dict()}), 200

    @app.route('/api/cows/<int:cow_id>', methods=['DELETE'])
    @jwt_required()
    def delete_cow(cow_id):
        user = get_current_user()
        if user.role != 'ADMIN':
            return jsonify({'error': 'Only Admin can remove cow registrations.'}), 403

        cow = Cow.query.get_or_404(cow_id)
        cowcare_id = cow.cowcare_id
        db.session.delete(cow)
        db.session.add(AuditLog(
            user_id=user.id,
            action="COW_DELETED",
            entity_type="COW",
            entity_id=cow_id,
            details=f"Deleted cow {cowcare_id}"
        ))
        db.session.commit()
        return jsonify({'message': f"Cow {cowcare_id} deleted successfully."}), 200

    # -------------------------------------------------------------
    # Body Condition Score (BCS) Module
    # -------------------------------------------------------------
    @app.route('/api/cows/<int:cow_id>/bcs', methods=['POST'])
    @jwt_required()
    def record_bcs(cow_id):
        user = get_current_user()
        if user.role not in ['ADMIN', 'VETERINARIAN', 'MONITORING_STAFF']:
            return jsonify({'error': 'Unauthorized to record BCS.'}), 403

        cow = Cow.query.get_or_404(cow_id)
        data = request.get_json() or {}

        try:
            bcs_val = float(data.get('bcs_value', 3.0))
        except ValueError:
            return jsonify({'error': 'BCS value must be a valid number.'}), 400

        if bcs_val < 1.0 or bcs_val > 5.0:
            return jsonify({'error': 'BCS value must be between 1.0 and 5.0 (Dairy 5-point scale).'}), 400

        assessment_date_str = data.get('assessment_date', date.today().isoformat())
        assessment_date = datetime.strptime(assessment_date_str, '%Y-%m-%d').date()

        prev_rec = cow.bcs_records.order_by(BCSRecord.assessment_date.desc()).first()
        prev_bcs = prev_rec.bcs_value if prev_rec else None
        bcs_change = round(bcs_val - prev_bcs, 2) if prev_bcs is not None else 0.0

        # Rapid loss threshold: loss > 0.5 units
        flag_review = False
        if prev_bcs and (prev_bcs - bcs_val) >= 0.5:
            flag_review = True
            # Screen anomaly
            alert_dict = AnomalyScreeningEngine.evaluate_bcs_change(
                cowcare_id=cow.cowcare_id,
                current_bcs=bcs_val,
                previous_bcs=prev_bcs,
                days_between=30,
                assigned_vet_id=cow.assigned_vet_id
            )
            if alert_dict:
                alert = AnomalyAlert(cow_id=cow.id, **alert_dict)
                db.session.add(alert)

        bcs_entry = BCSRecord(
            cow_id=cow.id,
            bcs_value=bcs_val,
            assessment_date=assessment_date,
            assessor_id=user.id,
            assessor_name=user.full_name,
            notes=data.get('notes'),
            photo_url=data.get('photo_url'),
            previous_bcs=prev_bcs,
            bcs_change=bcs_change,
            flag_review_required=flag_review
        )
        cow.current_bcs = bcs_val
        db.session.add(bcs_entry)

        # Trigger automatic recalculated nutrition baseline
        nutr = calculate_nutritional_requirements(
            body_weight_kg=cow.current_weight_kg,
            bcs=bcs_val,
            lactation_status=cow.lactation_status,
            daily_milk_production_litres=cow.daily_milk_production_litres,
            days_pregnant=cow.days_pregnant
        )
        new_assessment = NutritionAssessment(
            cow_id=cow.id,
            assessment_date=date.today(),
            body_weight_kg=cow.current_weight_kg,
            bcs=bcs_val,
            milk_yield_kg=nutr['milk_yield_kg'],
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
        db.session.add(new_assessment)

        db.session.commit()
        return jsonify({
            'message': 'BCS record saved successfully.',
            'bcs': bcs_entry.to_dict(),
            'flag_review_required': flag_review
        }), 201

    @app.route('/api/cows/<int:cow_id>/weights', methods=['POST'])
    @jwt_required()
    def record_weight(cow_id):
        user = get_current_user()
        cow = Cow.query.get_or_404(cow_id)
        data = request.get_json() or {}

        try:
            wt_val = float(data.get('weight_kg', 450.0))
        except ValueError:
            return jsonify({'error': 'Weight must be a valid number.'}), 400

        rec_date_str = data.get('recorded_date', date.today().isoformat())
        rec_date = datetime.strptime(rec_date_str, '%Y-%m-%d').date()

        wt_entry = WeightRecord(
            cow_id=cow.id,
            weight_kg=wt_val,
            recorded_date=rec_date,
            recorded_by_id=user.id,
            notes=data.get('notes')
        )
        cow.current_weight_kg = wt_val
        db.session.add(wt_entry)
        db.session.commit()
        return jsonify({'message': 'Weight recorded.', 'weight': wt_entry.to_dict()}), 201

    # -------------------------------------------------------------
    # Personalized Nutrition Engine Endpoints
    # -------------------------------------------------------------
    @app.route('/api/cows/<int:cow_id>/nutrition/calculate', methods=['POST'])
    @jwt_required()
    def calculate_nutrition(cow_id):
        cow = Cow.query.get_or_404(cow_id)
        data = request.get_json() or {}

        body_weight = float(data.get('body_weight_kg', cow.current_weight_kg))
        bcs = float(data.get('bcs', cow.current_bcs))
        milk_yield = float(data.get('daily_milk_production_litres', cow.daily_milk_production_litres))
        days_pregnant = int(data.get('days_pregnant', cow.days_pregnant))
        ambient_temp = float(data.get('ambient_temp_c', 20.0))

        req = calculate_nutritional_requirements(
            body_weight_kg=body_weight,
            bcs=bcs,
            lactation_status=cow.lactation_status,
            daily_milk_production_litres=milk_yield,
            days_pregnant=days_pregnant,
            ambient_temp_c=ambient_temp
        )

        assessment = NutritionAssessment(
            cow_id=cow.id,
            assessment_date=date.today(),
            body_weight_kg=body_weight,
            bcs=bcs,
            milk_yield_kg=req['milk_yield_kg'],
            days_in_milk=req['days_in_milk'],
            ambient_temp_c=ambient_temp,
            estimated_dmi_kg=req['estimated_dmi_kg'],
            net_energy_maint_mcal=req['net_energy_maint_mcal'],
            net_energy_lact_mcal=req['net_energy_lact_mcal'],
            total_net_energy_mcal=req['total_net_energy_mcal'],
            crude_protein_req_g=req['crude_protein_req_g'],
            estimated_water_req_litres=req['estimated_water_req_litres'],
            equation_reference=req['equation_reference'],
            assumptions_notes=req['assumptions_notes'],
            assessment_status=req['assessment_status'],
            confidence_score=req['confidence_score']
        )
        db.session.add(assessment)
        db.session.commit()

        return jsonify({'assessment': assessment.to_dict(), 'details': req}), 200

    # -------------------------------------------------------------
    # Food Intake Monitoring & Sensor Simulator
    # -------------------------------------------------------------
    @app.route('/api/cows/<int:cow_id>/feed-intake', methods=['GET'])
    @jwt_required()
    def get_feed_intake(cow_id):
        cow = Cow.query.get_or_404(cow_id)
        events = cow.feed_events.order_by(FeedIntakeEvent.timestamp.desc()).limit(100).all()

        # Aggregate daily records
        daily_map = {}
        for ev in cow.feed_events.order_by(FeedIntakeEvent.timestamp.asc()).all():
            d_str = ev.timestamp.strftime('%Y-%m-%d')
            if d_str not in daily_map:
                daily_map[d_str] = {
                    'date': d_str,
                    'events_count': 0,
                    'total_feed_disappearance_kg': 0.0,
                    'total_dmi_kg': 0.0,
                    'total_duration_minutes': 0.0,
                    'data_source': ev.data_source
                }
            if ev.validation_flag == 'VALID':
                daily_map[d_str]['events_count'] += 1
                daily_map[d_str]['total_feed_disappearance_kg'] += ev.feed_disappearance_kg
                daily_map[d_str]['total_dmi_kg'] += ev.estimated_dmi_consumed_kg
                daily_map[d_str]['total_duration_minutes'] += (ev.duration_seconds / 60.0)

        daily_list = []
        for d in sorted(daily_map.keys()):
            entry = daily_map[d]
            entry['total_feed_disappearance_kg'] = round(entry['total_feed_disappearance_kg'], 2)
            entry['total_dmi_kg'] = round(entry['total_dmi_kg'], 2)
            entry['total_duration_minutes'] = round(entry['total_duration_minutes'], 1)
            daily_list.append(entry)

        # Latest assessment for comparison
        latest_nutr = cow.nutrition_assessments.order_by(NutritionAssessment.assessment_date.desc()).first()
        req_dmi = latest_nutr.estimated_dmi_kg if latest_nutr else 18.0

        return jsonify({
            'cowcare_id': cow.cowcare_id,
            'recent_events': [e.to_dict() for e in events],
            'daily_aggregates': daily_list,
            'reference_target_dmi_kg': req_dmi
        }), 200

    @app.route('/api/intake/feed/manual', methods=['POST'])
    @jwt_required()
    def record_manual_feed():
        user = get_current_user()
        data = request.get_json() or {}
        cow_id = data.get('cow_id')
        cow = Cow.query.get_or_404(cow_id)

        validated = SensorPipeline.validate_feed_event(
            cow_id=cow.id,
            rfid_tag=cow.rfid_tag,
            station_id=data.get('station_id', 'MANUAL-BUNK-01'),
            weight_before_kg=float(data.get('weight_before_kg', 10.0)),
            weight_after_kg=float(data.get('weight_after_kg', 4.0)),
            duration_seconds=int(data.get('duration_seconds', 600)),
            feed_type_id=data.get('feed_type_id'),
            moisture_pct=float(data.get('feed_moisture_pct', 12.0)),
            sensor_id='MANUAL-OBSERVATION',
            data_source='MANUAL_ENTRY',
            timestamp=datetime.strptime(data['timestamp'], '%Y-%m-%d %H:%M:%S') if data.get('timestamp') else datetime.utcnow()
        )

        event = FeedIntakeEvent(**validated)
        db.session.add(event)
        db.session.commit()
        return jsonify({'message': 'Manual feeding record added.', 'event': event.to_dict()}), 201

    @app.route('/api/intake/simulate', methods=['POST'])
    @jwt_required()
    def trigger_sensor_simulation():
        """
        Generates simulated RFID feeding & water sensor events for cows.
        Explicitly marked with data_source = 'SIMULATED'.
        """
        data = request.get_json() or {}
        cow_id = data.get('cow_id')
        days = int(data.get('days', 5))

        if cow_id:
            cows = [Cow.query.get_or_404(cow_id)]
        else:
            cows = Cow.query.filter_by(status='ACTIVE').limit(10).all()

        total_feed = 0
        total_water = 0
        for cow in cows:
            res = generate_simulated_readings_for_cow(cow, days_back=days)
            total_feed += res['feed_events_created']
            total_water += res['water_events_created']

        return jsonify({
            'message': f"Simulated sensor events generated successfully.",
            'feed_events_created': total_feed,
            'water_events_created': total_water,
            'data_source': 'SIMULATED'
        }), 200

    # -------------------------------------------------------------
    # Water Intake Monitoring
    # -------------------------------------------------------------
    @app.route('/api/cows/<int:cow_id>/water-intake', methods=['GET'])
    @jwt_required()
    def get_water_intake(cow_id):
        cow = Cow.query.get_or_404(cow_id)
        events = cow.water_events.order_by(WaterIntakeEvent.timestamp.desc()).limit(100).all()

        daily_map = {}
        for ev in cow.water_events.order_by(WaterIntakeEvent.timestamp.asc()).all():
            d_str = ev.timestamp.strftime('%Y-%m-%d')
            if d_str not in daily_map:
                daily_map[d_str] = {
                    'date': d_str,
                    'events_count': 0,
                    'total_litres': 0.0,
                    'data_source': ev.data_source
                }
            if ev.validation_flag == 'VALID':
                daily_map[d_str]['events_count'] += 1
                daily_map[d_str]['total_litres'] += ev.volume_litres

        daily_list = []
        for d in sorted(daily_map.keys()):
            entry = daily_map[d]
            entry['total_litres'] = round(entry['total_litres'], 1)
            daily_list.append(entry)

        latest_nutr = cow.nutrition_assessments.order_by(NutritionAssessment.assessment_date.desc()).first()
        req_water = latest_nutr.estimated_water_req_litres if latest_nutr else 65.0

        return jsonify({
            'cowcare_id': cow.cowcare_id,
            'recent_events': [e.to_dict() for e in events],
            'daily_aggregates': daily_list,
            'reference_target_water_litres': req_water
        }), 200

    @app.route('/api/intake/water/manual', methods=['POST'])
    @jwt_required()
    def record_manual_water():
        user = get_current_user()
        data = request.get_json() or {}
        cow_id = data.get('cow_id')
        cow = Cow.query.get_or_404(cow_id)

        validated = SensorPipeline.validate_water_event(
            cow_id=cow.id,
            rfid_tag=cow.rfid_tag,
            station_id=data.get('station_id', 'MANUAL-TROUGH-01'),
            volume_litres=float(data.get('volume_litres', 15.0)),
            duration_seconds=int(data.get('duration_seconds', 60)),
            sensor_id='MANUAL-OBSERVATION',
            data_source='MANUAL_ENTRY',
            timestamp=datetime.strptime(data['timestamp'], '%Y-%m-%d %H:%M:%S') if data.get('timestamp') else datetime.utcnow()
        )

        event = WaterIntakeEvent(**validated)
        db.session.add(event)
        db.session.commit()
        return jsonify({'message': 'Manual water intake recorded.', 'event': event.to_dict()}), 201

    # -------------------------------------------------------------
    # Computer Vision & Behaviour Analysis
    # -------------------------------------------------------------
    @app.route('/api/video/analyze', methods=['POST'])
    @jwt_required()
    def analyze_pen_video():
        """
        Performs AI/OpenCV analysis on pen video.
        Distinguishes zone occupancy from actual nutrient ingestion.
        """
        data = request.form.to_dict() if request.form else (request.get_json() or {})
        cow_id = data.get('cow_id')
        cow = Cow.query.get(cow_id) if cow_id else Cow.query.first()

        video_file = request.files.get('video')
        upload_dir = os.path.join(os.path.dirname(__file__), 'uploads')
        os.makedirs(upload_dir, exist_ok=True)

        if video_file:
            input_path = os.path.join(upload_dir, f"input_{int(datetime.utcnow().timestamp())}.mp4")
            video_file.save(input_path)
        else:
            # Generate sample test video dynamically
            input_path = os.path.join(upload_dir, "synthetic_pen_cam.mp4")
            if not os.path.exists(input_path):
                create_sample_synthetic_video(input_path, duration_sec=6)

        output_path = os.path.join(upload_dir, f"annotated_{int(datetime.utcnow().timestamp())}.mp4")

        analyzer = VideoAnalyzer()
        results = analyzer.analyze_video(
            video_path=input_path,
            output_path=output_path,
            max_frames=120
        )

        # Record behaviour observation
        if cow:
            obs = BehaviouralObservation(
                cow_id=cow.id,
                observation_date=date.today(),
                video_source_name=results['video_name'],
                feeding_zone_seconds=int(results['feeding_zone_seconds']),
                drinking_zone_seconds=int(results['drinking_zone_seconds']),
                observation_zone_seconds=int(results['observation_zone_seconds']),
                feeding_visits=results['feeding_visits'],
                drinking_visits=results['drinking_visits'],
                activity_index=results['activity_index'],
                tracking_confidence_pct=results['tracking_confidence_pct'],
                notes=f"Processed with {results['model_used']}."
            )
            db.session.add(obs)
            db.session.commit()

        return jsonify({'results': results, 'cowcare_id': cow.cowcare_id if cow else None}), 200

    # -------------------------------------------------------------
    # Health Anomaly Screening Engine
    # -------------------------------------------------------------
    @app.route('/api/anomalies/screen', methods=['POST'])
    @jwt_required()
    def run_anomaly_screening():
        """
        Runs transparent rule-based screening and Isolation Forest across herd.
        """
        cows = Cow.query.filter_by(status='ACTIVE').all()
        new_alerts = []

        for cow in cows:
            # 1. Collect last 7 days of daily feed records
            daily_feeds = {}
            for fe in cow.feed_events.filter(FeedIntakeEvent.validation_flag == 'VALID').all():
                ds = fe.timestamp.strftime('%Y-%m-%d')
                daily_feeds[ds] = daily_feeds.get(ds, 0.0) + fe.estimated_dmi_consumed_kg

            vals = list(daily_feeds.values())
            if len(vals) >= 4:
                today_val = vals[-1]
                history = vals[:-1]
                alert_dict = AnomalyScreeningEngine.evaluate_feed_intake(
                    cowcare_id=cow.cowcare_id,
                    observed_feed_kg=today_val,
                    historical_feed_records=history,
                    assigned_vet_id=cow.assigned_vet_id
                )
                if alert_dict:
                    # Check for duplicate open alert
                    existing = AnomalyAlert.query.filter_by(
                        cow_id=cow.id,
                        rule_triggered=alert_dict['rule_triggered'],
                        review_status='OPEN'
                    ).first()
                    if not existing:
                        alert = AnomalyAlert(cow_id=cow.id, **alert_dict)
                        db.session.add(alert)
                        new_alerts.append(alert_dict)

            # 2. Water intake screening
            daily_waters = {}
            for we in cow.water_events.filter(WaterIntakeEvent.validation_flag == 'VALID').all():
                ds = we.timestamp.strftime('%Y-%m-%d')
                daily_waters[ds] = daily_waters.get(ds, 0.0) + we.volume_litres

            w_vals = list(daily_waters.values())
            if len(w_vals) >= 4:
                today_w = w_vals[-1]
                w_history = w_vals[:-1]
                alert_w = AnomalyScreeningEngine.evaluate_water_intake(
                    cowcare_id=cow.cowcare_id,
                    observed_water_litres=today_w,
                    calculated_requirement_litres=65.0,
                    historical_water_records=w_history,
                    assigned_vet_id=cow.assigned_vet_id
                )
                if alert_w:
                    existing = AnomalyAlert.query.filter_by(
                        cow_id=cow.id,
                        rule_triggered=alert_w['rule_triggered'],
                        review_status='OPEN'
                    ).first()
                    if not existing:
                        alert = AnomalyAlert(cow_id=cow.id, **alert_w)
                        db.session.add(alert)
                        new_alerts.append(alert_w)

        db.session.commit()
        return jsonify({'message': f"Screening complete. Generated {len(new_alerts)} new alerts.", 'alerts': new_alerts}), 200

    @app.route('/api/anomalies', methods=['GET'])
    @jwt_required()
    def list_anomalies():
        user = get_current_user()
        query = AnomalyAlert.query

        if user.role == 'OWNER' and user.owner_profile:
            query = query.join(Cow).filter(Cow.owner_id == user.owner_profile.id)
        elif user.role == 'VETERINARIAN' and user.vet_profile:
            # show either assigned or all
            pass

        status = request.args.get('status')
        if status:
            query = query.filter(AnomalyAlert.status == status)

        review_status = request.args.get('review_status')
        if review_status:
            query = query.filter(AnomalyAlert.review_status == review_status)

        alerts = query.order_by(AnomalyAlert.observation_timestamp.desc()).all()
        return jsonify({'alerts': [a.to_dict() for a in alerts]}), 200

    @app.route('/api/anomalies/<int:alert_id>/review', methods=['PUT'])
    @jwt_required()
    def review_anomaly(alert_id):
        user = get_current_user()
        if user.role not in ['VETERINARIAN', 'ADMIN']:
            return jsonify({'error': 'Only Veterinarians or Admins can review and resolve health alerts.'}), 403

        alert = AnomalyAlert.query.get_or_404(alert_id)
        data = request.get_json() or {}

        alert.review_status = data.get('review_status', 'RESOLVED')
        alert.vet_notes = data.get('vet_notes', '')
        alert.reviewed_at = datetime.utcnow()
        alert.reviewed_by_id = user.id

        db.session.commit()
        return jsonify({'message': 'Alert review updated.', 'alert': alert.to_dict()}), 200

    # -------------------------------------------------------------
    # Emergency SOS System
    # -------------------------------------------------------------
    @app.route('/api/emergencies/sos', methods=['POST'])
    @jwt_required()
    def trigger_emergency_sos():
        """
        Prominent Emergency SOS trigger.
        Works independently of AI health predictions.
        """
        user = get_current_user()
        data = request.get_json() or {}

        cow_id = data.get('cow_id')
        emergency_type = data.get('emergency_type', 'OTHER')
        description = data.get('description')

        if not cow_id or not description:
            return jsonify({'error': 'Cow ID and emergency description are required.'}), 400

        cow = Cow.query.get_or_404(cow_id)

        # Prevent duplicate rapid requests
        recent_cutoff = datetime.utcnow() - timedelta(minutes=2)
        existing_sos = Emergency.query.filter(
            Emergency.cow_id == cow.id,
            Emergency.timestamp >= recent_cutoff,
            Emergency.status.in_(['CREATED', 'NOTIFIED', 'NOTIFICATION_PENDING', 'ACKNOWLEDGED'])
        ).first()

        if existing_sos:
            return jsonify({
                'message': 'An active emergency SOS was already registered for this animal within the last 2 minutes.',
                'emergency': existing_sos.to_dict()
            }), 200

        emergency = EmergencySOSEngine.trigger_sos(
            cow_id=cow.id,
            triggered_by_user_id=user.id,
            emergency_type=emergency_type,
            description=description,
            location_facility_override=data.get('location_facility'),
            location_pen_override=data.get('location_pen')
        )

        return jsonify({
            'message': 'CRITICAL SOS DISPATCHED: Responders, veterinarian, and owner notified.',
            'emergency': emergency.to_dict()
        }), 201

    @app.route('/api/emergencies', methods=['GET'])
    @jwt_required()
    def list_emergencies():
        user = get_current_user()
        query = Emergency.query

        if user.role == 'OWNER' and user.owner_profile:
            query = query.filter_by(owner_id=user.owner_profile.id)

        status = request.args.get('status')
        if status:
            query = query.filter_by(status=status)

        emergencies = query.order_by(Emergency.timestamp.desc()).all()
        return jsonify({'emergencies': [e.to_dict() for e in emergencies]}), 200

    @app.route('/api/emergencies/<int:emergency_id>', methods=['GET'])
    @jwt_required()
    def get_emergency_detail(emergency_id):
        user = get_current_user()
        em = Emergency.query.get_or_404(emergency_id)

        if user.role == 'OWNER' and (not user.owner_profile or em.owner_id != user.owner_profile.id):
            return jsonify({'error': 'Unauthorized.'}), 403

        notifications = [n.to_dict() for n in em.notifications]
        history = [h.to_dict() for h in em.history]

        return jsonify({
            'emergency': em.to_dict(),
            'notifications': notifications,
            'history': history,
            'cow': em.cow.to_dict() if em.cow else None
        }), 200

    @app.route('/api/emergencies/<int:emergency_id>/acknowledge', methods=['POST'])
    @jwt_required()
    def acknowledge_sos(emergency_id):
        user = get_current_user()
        data = request.get_json() or {}
        notes = data.get('notes')

        em = EmergencySOSEngine.acknowledge_emergency(emergency_id, user.id, notes)
        return jsonify({'message': 'Emergency SOS acknowledged.', 'emergency': em.to_dict()}), 200

    @app.route('/api/emergencies/<int:emergency_id>/resolve', methods=['POST'])
    @jwt_required()
    def resolve_sos(emergency_id):
        user = get_current_user()
        if user.role not in ['VETERINARIAN', 'ADMIN']:
            return jsonify({'error': 'Only Veterinarians or Admins can mark emergencies resolved.'}), 403

        data = request.get_json() or {}
        notes = data.get('resolution_notes')
        if not notes:
            return jsonify({'error': 'Resolution clinical notes are required.'}), 400

        em = EmergencySOSEngine.resolve_emergency(emergency_id, user.id, notes)
        return jsonify({'message': 'Emergency resolved successfully.', 'emergency': em.to_dict()}), 200

    @app.route('/api/emergencies/<int:emergency_id>/cancel', methods=['POST'])
    @jwt_required()
    def cancel_sos(emergency_id):
        user = get_current_user()
        data = request.get_json() or {}
        reason = data.get('reason')
        if not reason:
            return jsonify({'error': 'Cancellation reason required.'}), 400

        em = EmergencySOSEngine.cancel_emergency(emergency_id, user.id, reason)
        return jsonify({'message': 'Emergency cancelled.', 'emergency': em.to_dict()}), 200

    @app.route('/api/emergencies/escalate', methods=['POST'])
    @jwt_required()
    def run_escalation():
        escalated = EmergencySOSEngine.run_escalation_cycle()
        return jsonify({'message': f"Escalation scan executed. {escalated} alerts escalated."}), 200

    # -------------------------------------------------------------
    # Real Database-Backed Dashboard Statistics
    # -------------------------------------------------------------
    @app.route('/api/dashboard/stats', methods=['GET'])
    @jwt_required()
    def get_dashboard_stats():
        user = get_current_user()
        today = date.today()

        cow_query = Cow.query
        alert_query = AnomalyAlert.query
        emerg_query = Emergency.query

        if user.role == 'OWNER' and user.owner_profile:
            cow_query = cow_query.filter_by(owner_id=user.owner_profile.id)
            alert_query = alert_query.join(Cow).filter(Cow.owner_id == user.owner_profile.id)
            emerg_query = emerg_query.filter_by(owner_id=user.owner_profile.id)
        elif user.role == 'VETERINARIAN' and user.vet_profile:
            # Stats relevant to assigned cows
            cow_query = cow_query.filter_by(assigned_vet_id=user.vet_profile.id)

        total_registered_cows = cow_query.count()
        active_monitoring_cases = cow_query.filter_by(status='ACTIVE').count()

        # Cows with recorded intake events today
        cows_monitored_today = db.session.query(FeedIntakeEvent.cow_id).filter(
            FeedIntakeEvent.timestamp >= datetime.combine(today, datetime.min.time())
        ).distinct().count()

        cows_with_intake_deviations = alert_query.filter(
            AnomalyAlert.review_status == 'OPEN',
            AnomalyAlert.triggering_metric.in_(['FEED_INTAKE_ACUTE_DEFICIT', 'FEED_INTAKE_MODERATE_DROP', 'WATER_INTAKE_CRITICAL_LOW', 'WATER_INTAKE_MODERATE_DEFICIT'])
        ).count()

        cows_requiring_vet_review = alert_query.filter(
            AnomalyAlert.review_status == 'OPEN',
            AnomalyAlert.status.in_(['REVIEW_REQUIRED', 'URGENT_VETERINARY_REVIEW', 'EMERGENCY'])
        ).count()

        active_emergencies = emerg_query.filter(
            Emergency.status.in_(['CREATED', 'NOTIFICATION_PENDING', 'NOTIFIED', 'ACKNOWLEDGED', 'VETERINARIAN_ASSIGNED', 'UNDER_REVIEW'])
        ).count()

        unacknowledged_emergencies = emerg_query.filter(
            Emergency.status.in_(['CREATED', 'NOTIFICATION_PENDING', 'NOTIFIED'])
        ).count()

        appointments_due = Appointment.query.filter(
            Appointment.appointment_date >= datetime.utcnow(),
            Appointment.status.in_(['REQUESTED', 'CONFIRMED'])
        ).count()

        vaccinations_due = VaccinationRecord.query.filter(
            VaccinationRecord.next_due_date <= (today + timedelta(days=14)),
            VaccinationRecord.next_due_date >= today
        ).count()

        return jsonify({
            'total_registered_cows': total_registered_cows,
            'active_monitoring_cases': active_monitoring_cases,
            'cows_monitored_today': cows_monitored_today,
            'cows_with_intake_deviations': cows_with_intake_deviations,
            'cows_requiring_vet_review': cows_requiring_vet_review,
            'active_emergencies': active_emergencies,
            'unacknowledged_emergencies': unacknowledged_emergencies,
            'appointments_due': appointments_due,
            'vaccinations_due': vaccinations_due
        }), 200

    @app.route('/api/dashboard/charts', methods=['GET'])
    @jwt_required()
    def get_dashboard_charts():
        user = get_current_user()

        cow_query = Cow.query
        if user.role == 'OWNER' and user.owner_profile:
            cow_query = cow_query.filter_by(owner_id=user.owner_profile.id)

        cows = cow_query.all()

        # BCS Distribution
        bcs_bins = {'<2.5 (Under)': 0, '2.5-3.0 (Moderate)': 0, '3.0-3.5 (Ideal)': 0, '3.5-4.0 (Good)': 0, '>4.0 (Over)': 0}
        for c in cows:
            score = c.current_bcs
            if score < 2.5:
                bcs_bins['<2.5 (Under)'] += 1
            elif score <= 3.0:
                bcs_bins['2.5-3.0 (Moderate)'] += 1
            elif score <= 3.5:
                bcs_bins['3.0-3.5 (Ideal)'] += 1
            elif score <= 4.0:
                bcs_bins['3.5-4.0 (Good)'] += 1
            else:
                bcs_bins['>4.0 (Over)'] += 1

        bcs_distribution = [{'range': k, 'count': v} for k, v in bcs_bins.items()]

        # Weight distribution
        weight_bins = {'<400kg': 0, '400-500kg': 0, '500-600kg': 0, '600-700kg': 0, '>700kg': 0}
        for c in cows:
            w = c.current_weight_kg
            if w < 400:
                weight_bins['<400kg'] += 1
            elif w <= 500:
                weight_bins['400-500kg'] += 1
            elif w <= 600:
                weight_bins['500-600kg'] += 1
            elif w <= 700:
                weight_bins['600-700kg'] += 1
            else:
                weight_bins['>700kg'] += 1

        weight_distribution = [{'range': k, 'count': v} for k, v in weight_bins.items()]

        # Past 7 days Intake Trends across herd
        today = date.today()
        trend_dates = [(today - timedelta(days=i)) for i in range(6, -1, -1)]
        intake_trends = []

        for d in trend_dates:
            d_start = datetime.combine(d, datetime.min.time())
            d_end = datetime.combine(d, datetime.max.time())

            feed_agg = db.session.query(db.func.sum(FeedIntakeEvent.estimated_dmi_consumed_kg)).filter(
                FeedIntakeEvent.timestamp >= d_start,
                FeedIntakeEvent.timestamp <= d_end,
                FeedIntakeEvent.validation_flag == 'VALID'
            ).scalar() or 0.0

            water_agg = db.session.query(db.func.sum(WaterIntakeEvent.volume_litres)).filter(
                WaterIntakeEvent.timestamp >= d_start,
                WaterIntakeEvent.timestamp <= d_end,
                WaterIntakeEvent.validation_flag == 'VALID'
            ).scalar() or 0.0

            intake_trends.append({
                'date': d.strftime('%b %d'),
                'avg_dmi_kg': round(feed_agg / max(1, len(cows)), 2),
                'avg_water_litres': round(water_agg / max(1, len(cows)), 1)
            })

        return jsonify({
            'bcs_distribution': bcs_distribution,
            'weight_distribution': weight_distribution,
            'intake_trends': intake_trends
        }), 200

    # -------------------------------------------------------------
    # Consultations & Appointments
    # -------------------------------------------------------------
    @app.route('/api/cows/<int:cow_id>/consultations', methods=['POST'])
    @jwt_required()
    def add_consultation(cow_id):
        user = get_current_user()
        if user.role != 'VETERINARIAN':
            return jsonify({'error': 'Only licensed veterinarians can record clinical consultations.'}), 403

        cow = Cow.query.get_or_404(cow_id)
        data = request.get_json() or {}

        consultation = VeterinaryConsultation(
            cow_id=cow.id,
            vet_id=user.vet_profile.id if user.vet_profile else 1,
            consultation_date=datetime.utcnow(),
            symptoms_observed=data.get('symptoms_observed', 'Routine checkup'),
            clinical_findings=data.get('clinical_findings', 'Normal heart/lung sounds.'),
            preliminary_assessment=data.get('preliminary_assessment', 'Healthy'),
            treatment_plan=data.get('treatment_plan', 'Maintain standard TMR ration'),
            prescribed_medications=data.get('prescribed_medications'),
            follow_up_date=datetime.strptime(data['follow_up_date'], '%Y-%m-%d').date() if data.get('follow_up_date') else None,
            notes=data.get('notes')
        )
        db.session.add(consultation)
        db.session.commit()
        return jsonify({'message': 'Consultation saved.', 'consultation': consultation.to_dict()}), 201

    @app.route('/api/appointments', methods=['GET', 'POST'])
    @jwt_required()
    def handle_appointments():
        user = get_current_user()

        if request.method == 'POST':
            data = request.get_json() or {}
            cow_id = data.get('cow_id')
            cow = Cow.query.get_or_404(cow_id)
            vet_id = data.get('vet_id', cow.assigned_vet_id or 1)

            appt = Appointment(
                cow_id=cow.id,
                requested_by_user_id=user.id,
                vet_id=vet_id,
                appointment_date=datetime.strptime(data['appointment_date'], '%Y-%m-%d %H:%M:%S'),
                reason=data.get('reason', 'Veterinary consultation request')
            )
            db.session.add(appt)
            db.session.commit()
            return jsonify({'message': 'Appointment requested.', 'appointment': appt.to_dict()}), 201

        query = Appointment.query
        if user.role == 'OWNER':
            query = query.filter_by(requested_by_user_id=user.id)
        elif user.role == 'VETERINARIAN' and user.vet_profile:
            query = query.filter_by(vet_id=user.vet_profile.id)

        appts = query.order_by(Appointment.appointment_date.desc()).all()
        return jsonify({'appointments': [a.to_dict() for a in appts]}), 200

    @app.route('/api/appointments/<int:appt_id>', methods=['PUT'])
    @jwt_required()
    def update_appointment(appt_id):
        user = get_current_user()
        appt = Appointment.query.get_or_404(appt_id)
        data = request.get_json() or {}

        if 'status' in data:
            appt.status = data['status']
        if 'notes' in data:
            appt.notes = data['notes']

        db.session.commit()
        return jsonify({'message': 'Appointment updated.', 'appointment': appt.to_dict()}), 200

    # -------------------------------------------------------------
    # Reports & CSV Exports
    # -------------------------------------------------------------
    @app.route('/api/reports/cow/<int:cow_id>/csv', methods=['GET'])
    @jwt_required()
    def export_cow_csv(cow_id):
        cow = Cow.query.get_or_404(cow_id)
        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow(['CowCare ID', 'RFID Tag', 'Breed', 'Weight (kg)', 'BCS', 'Status', 'Owner', 'Vet'])
        writer.writerow([cow.cowcare_id, cow.rfid_tag, cow.breed, cow.current_weight_kg, cow.current_bcs,
                         cow.status, cow.owner.user.full_name if cow.owner and cow.owner.user else '',
                         cow.assigned_vet.user.full_name if cow.assigned_vet and cow.assigned_vet.user else ''])

        writer.writerow([])
        writer.writerow(['--- BCS History ---'])
        writer.writerow(['Date', 'BCS Value', 'Assessor', 'Notes', 'Flag Review'])
        for b in cow.bcs_records.order_by(BCSRecord.assessment_date.desc()).all():
            writer.writerow([b.assessment_date, b.bcs_value, b.assessor_name, b.notes, b.flag_review_required])

        writer.writerow([])
        writer.writerow(['--- Recent Feed Intake Events (Apparent Disappearance) ---'])
        writer.writerow(['Timestamp', 'Station', 'Disappearance (kg)', 'Estimated DMI (kg)', 'Duration (s)', 'Data Source', 'Validation'])
        for f in cow.feed_events.order_by(FeedIntakeEvent.timestamp.desc()).limit(50).all():
            writer.writerow([f.timestamp, f.station_id, f.feed_disappearance_kg, f.estimated_dmi_consumed_kg, f.duration_seconds, f.data_source, f.validation_flag])

        writer.writerow([])
        writer.writerow(['--- Recent Water Intake Events ---'])
        writer.writerow(['Timestamp', 'Station', 'Volume (L)', 'Confidence', 'Data Source', 'Validation'])
        for w in cow.water_events.order_by(WaterIntakeEvent.timestamp.desc()).limit(50).all():
            writer.writerow([w.timestamp, w.station_id, w.volume_litres, w.measurement_confidence, w.data_source, w.validation_flag])

        output.seek(0)
        return make_response(output.getvalue(), 200, {
            'Content-Type': 'text/csv',
            'Content-Disposition': f"attachment; filename=cow_{cow.cowcare_id}_health_report.csv"
        })

    @app.route('/api/reports/emergencies/csv', methods=['GET'])
    @jwt_required()
    def export_emergencies_csv():
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['ID', 'CowCare ID', 'Type', 'Triggered By', 'Role', 'Status', 'Timestamp', 'Acknowledged At', 'Resolved At', 'Description'])
        for e in Emergency.query.order_by(Emergency.timestamp.desc()).all():
            writer.writerow([
                e.id, e.cowcare_id, e.emergency_type,
                e.triggered_by.full_name if e.triggered_by else '',
                e.trigger_role, e.status, e.timestamp,
                e.acknowledged_at, e.resolved_at, e.description
            ])
        output.seek(0)
        return make_response(output.getvalue(), 200, {
            'Content-Type': 'text/csv',
            'Content-Disposition': 'attachment; filename=emergencies_report.csv'
        })

    # -------------------------------------------------------------
    # Metadata Endpoints
    # -------------------------------------------------------------
    @app.route('/api/facilities', methods=['GET'])
    @jwt_required()
    def get_facilities():
        facs = MonitoringFacility.query.all()
        return jsonify({'facilities': [f.to_dict() for f in facs]}), 200

    @app.route('/api/owners', methods=['GET'])
    @jwt_required()
    def get_owners():
        owners = Owner.query.all()
        return jsonify({'owners': [o.to_dict() for o in owners]}), 200

    @app.route('/api/vets', methods=['GET'])
    @jwt_required()
    def get_vets():
        vets = Veterinarian.query.all()
        return jsonify({'vets': [v.to_dict() for v in vets]}), 200

    @app.route('/api/feed-types', methods=['GET'])
    @jwt_required()
    def get_feed_types():
        ft = FeedType.query.all()
        return jsonify({'feed_types': [f.to_dict() for f in ft]}), 200

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'CowCare AI Backend',
            'database': db.engine.url.drivername,
            'time': datetime.utcnow().isoformat()
        }), 200

    return app

if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=5000, debug=True)
