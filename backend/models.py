from datetime import datetime, date
from werkzeug.security import generate_password_hash, check_password_hash
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default='OWNER')  # ADMIN, VETERINARIAN, OWNER, MONITORING_STAFF
    full_name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(30), nullable=True)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    owner_profile = db.relationship('Owner', backref='user', uselist=False, cascade='all, delete-orphan')
    vet_profile = db.relationship('Veterinarian', backref='user', uselist=False, cascade='all, delete-orphan')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        data = {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
            'full_name': self.full_name,
            'phone': self.phone,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
        if self.role == 'OWNER' and self.owner_profile:
            data['owner_id'] = self.owner_profile.id
            data['farm_name'] = self.owner_profile.farm_name
        elif self.role == 'VETERINARIAN' and self.vet_profile:
            data['vet_id'] = self.vet_profile.id
            data['clinic_name'] = self.vet_profile.clinic_name
            data['specialization'] = self.vet_profile.specialization
        return data


class Owner(db.Model):
    __tablename__ = 'owners'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    farm_name = db.Column(db.String(150), nullable=True)
    address = db.Column(db.Text, nullable=True)
    emergency_phone = db.Column(db.String(30), nullable=False)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    cows = db.relationship('Cow', backref='owner', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'full_name': self.user.full_name if self.user else None,
            'email': self.user.email if self.user else None,
            'phone': self.user.phone if self.user else None,
            'farm_name': self.farm_name,
            'address': self.address,
            'emergency_phone': self.emergency_phone,
            'notes': self.notes,
            'cow_count': len(self.cows)
        }


class Veterinarian(db.Model):
    __tablename__ = 'veterinarians'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    license_number = db.Column(db.String(80), unique=True, nullable=False)
    clinic_name = db.Column(db.String(150), nullable=True)
    specialization = db.Column(db.String(100), default='Livestock & Bovine Medicine')
    emergency_phone = db.Column(db.String(30), nullable=False)
    is_available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    assigned_cows = db.relationship('Cow', backref='assigned_vet', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'full_name': self.user.full_name if self.user else None,
            'email': self.user.email if self.user else None,
            'phone': self.user.phone if self.user else None,
            'license_number': self.license_number,
            'clinic_name': self.clinic_name,
            'specialization': self.specialization,
            'emergency_phone': self.emergency_phone,
            'is_available': self.is_available,
            'assigned_cow_count': len(self.assigned_cows)
        }


class MonitoringFacility(db.Model):
    __tablename__ = 'monitoring_facilities'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    location = db.Column(db.String(200), nullable=False)
    contact_person = db.Column(db.String(100), nullable=True)
    contact_phone = db.Column(db.String(30), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    pens = db.relationship('Pen', backref='facility', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'location': self.location,
            'contact_person': self.contact_person,
            'contact_phone': self.contact_phone,
            'pens': [p.to_dict() for p in self.pens]
        }


class Pen(db.Model):
    __tablename__ = 'pens'

    id = db.Column(db.Integer, primary_key=True)
    facility_id = db.Column(db.Integer, db.ForeignKey('monitoring_facilities.id', ondelete='CASCADE'), nullable=False)
    pen_number = db.Column(db.String(50), nullable=False)
    capacity = db.Column(db.Integer, default=10)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'facility_id': self.facility_id,
            'pen_number': self.pen_number,
            'capacity': self.capacity,
            'notes': self.notes
        }


class Cow(db.Model):
    __tablename__ = 'cows'

    id = db.Column(db.Integer, primary_key=True)
    cowcare_id = db.Column(db.String(50), unique=True, nullable=False, index=True)
    rfid_tag = db.Column(db.String(50), unique=True, nullable=False, index=True)
    ear_tag = db.Column(db.String(50), unique=True, nullable=True)
    name = db.Column(db.String(80), nullable=True)
    photo_url = db.Column(db.String(255), nullable=True)
    breed = db.Column(db.String(80), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=True)
    estimated_age_months = db.Column(db.Integer, nullable=True)
    sex = db.Column(db.String(20), default='FEMALE', nullable=False)

    owner_id = db.Column(db.Integer, db.ForeignKey('owners.id', ondelete='RESTRICT'), nullable=False)
    assigned_vet_id = db.Column(db.Integer, db.ForeignKey('veterinarians.id', ondelete='SET NULL'), nullable=True)
    facility_id = db.Column(db.Integer, db.ForeignKey('monitoring_facilities.id', ondelete='SET NULL'), nullable=True)
    pen_id = db.Column(db.Integer, db.ForeignKey('pens.id', ondelete='SET NULL'), nullable=True)

    current_weight_kg = db.Column(db.Float, default=450.0, nullable=False)
    current_bcs = db.Column(db.Float, default=3.0, nullable=False)
    pregnancy_status = db.Column(db.String(30), default='NOT_PREGNANT')  # NOT_PREGNANT, PREGNANT, UNKNOWN
    days_pregnant = db.Column(db.Integer, default=0)
    lactation_status = db.Column(db.String(30), default='LACTATING')    # LACTATING, DRY, HEIFER, BULL
    lactation_stage = db.Column(db.String(30), default='MID')           # EARLY, MID, LATE, DRY, NONE
    daily_milk_production_litres = db.Column(db.Float, default=0.0)

    existing_conditions = db.Column(db.Text, nullable=True)
    vaccination_summary = db.Column(db.Text, nullable=True)
    allergies = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(30), default='ACTIVE')                 # ACTIVE, QUARANTINE, SOLD, DECEASED
    registration_date = db.Column(db.Date, default=date.today, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    facility = db.relationship('MonitoringFacility', backref='cows')
    pen = db.relationship('Pen', backref='cows')
    bcs_records = db.relationship('BCSRecord', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    weight_records = db.relationship('WeightRecord', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    nutrition_assessments = db.relationship('NutritionAssessment', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    feed_events = db.relationship('FeedIntakeEvent', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    water_events = db.relationship('WaterIntakeEvent', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    behaviour_records = db.relationship('BehaviouralObservation', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    anomaly_alerts = db.relationship('AnomalyAlert', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    emergencies = db.relationship('Emergency', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    consultations = db.relationship('VeterinaryConsultation', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    vaccinations = db.relationship('VaccinationRecord', backref='cow', lazy='dynamic', cascade='all, delete-orphan')
    appointments = db.relationship('Appointment', backref='cow', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'cowcare_id': self.cowcare_id,
            'rfid_tag': self.rfid_tag,
            'ear_tag': self.ear_tag,
            'name': self.name,
            'photo_url': self.photo_url,
            'breed': self.breed,
            'date_of_birth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'estimated_age_months': self.estimated_age_months,
            'sex': self.sex,
            'owner_id': self.owner_id,
            'owner_name': self.owner.user.full_name if self.owner and self.owner.user else 'Unknown',
            'farm_name': self.owner.farm_name if self.owner else None,
            'assigned_vet_id': self.assigned_vet_id,
            'vet_name': self.assigned_vet.user.full_name if self.assigned_vet and self.assigned_vet.user else 'Unassigned',
            'facility_id': self.facility_id,
            'facility_name': self.facility.name if self.facility else 'Unassigned',
            'pen_id': self.pen_id,
            'pen_number': self.pen.pen_number if self.pen else 'N/A',
            'current_weight_kg': self.current_weight_kg,
            'current_bcs': self.current_bcs,
            'pregnancy_status': self.pregnancy_status,
            'days_pregnant': self.days_pregnant,
            'lactation_status': self.lactation_status,
            'lactation_stage': self.lactation_stage,
            'daily_milk_production_litres': self.daily_milk_production_litres,
            'existing_conditions': self.existing_conditions,
            'vaccination_summary': self.vaccination_summary,
            'allergies': self.allergies,
            'status': self.status,
            'registration_date': self.registration_date.isoformat() if self.registration_date else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class BCSRecord(db.Model):
    __tablename__ = 'bcs_records'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    bcs_value = db.Column(db.Float, nullable=False)
    assessment_date = db.Column(db.Date, nullable=False)
    assessor_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    assessor_name = db.Column(db.String(100), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    photo_url = db.Column(db.String(255), nullable=True)
    previous_bcs = db.Column(db.Float, nullable=True)
    bcs_change = db.Column(db.Float, nullable=True)
    flag_review_required = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'bcs_value': self.bcs_value,
            'assessment_date': self.assessment_date.isoformat() if self.assessment_date else None,
            'assessor_id': self.assessor_id,
            'assessor_name': self.assessor_name,
            'notes': self.notes,
            'photo_url': self.photo_url,
            'previous_bcs': self.previous_bcs,
            'bcs_change': self.bcs_change,
            'flag_review_required': self.flag_review_required,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class WeightRecord(db.Model):
    __tablename__ = 'weight_records'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    weight_kg = db.Column(db.Float, nullable=False)
    recorded_date = db.Column(db.Date, nullable=False)
    recorded_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'weight_kg': self.weight_kg,
            'recorded_date': self.recorded_date.isoformat() if self.recorded_date else None,
            'recorded_by_id': self.recorded_by_id,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class FeedType(db.Model):
    __tablename__ = 'feed_types'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    category = db.Column(db.String(50), nullable=False)  # ROUGHAGE, CONCENTRATE, SILAGE, TMR, PASTURE
    dry_matter_pct = db.Column(db.Float, nullable=False, default=88.0)
    crude_protein_pct = db.Column(db.Float, nullable=False, default=16.0)
    net_energy_nel_mcal_kg = db.Column(db.Float, nullable=False, default=1.65)
    description = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'dry_matter_pct': self.dry_matter_pct,
            'crude_protein_pct': self.crude_protein_pct,
            'net_energy_nel_mcal_kg': self.net_energy_nel_mcal_kg,
            'description': self.description
        }


class NutritionAssessment(db.Model):
    __tablename__ = 'nutrition_assessments'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    assessment_date = db.Column(db.Date, nullable=False)
    body_weight_kg = db.Column(db.Float, nullable=False)
    bcs = db.Column(db.Float, nullable=False)
    milk_yield_kg = db.Column(db.Float, default=0.0)
    days_in_milk = db.Column(db.Integer, default=0)
    ambient_temp_c = db.Column(db.Float, default=20.0)
    estimated_dmi_kg = db.Column(db.Float, nullable=False)
    net_energy_maint_mcal = db.Column(db.Float, nullable=False)
    net_energy_lact_mcal = db.Column(db.Float, nullable=False)
    total_net_energy_mcal = db.Column(db.Float, nullable=False)
    crude_protein_req_g = db.Column(db.Float, nullable=False)
    estimated_water_req_litres = db.Column(db.Float, nullable=False)
    equation_reference = db.Column(db.String(255), nullable=False)
    assumptions_notes = db.Column(db.Text, nullable=True)
    assessment_status = db.Column(db.String(50), default='OPTIMAL')  # OPTIMAL, DEFICIT_RISK, EXCESS_RISK, REQUIRES_REVIEW
    confidence_score = db.Column(db.Float, default=0.95)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'assessment_date': self.assessment_date.isoformat() if self.assessment_date else None,
            'body_weight_kg': self.body_weight_kg,
            'bcs': self.bcs,
            'milk_yield_kg': self.milk_yield_kg,
            'days_in_milk': self.days_in_milk,
            'ambient_temp_c': self.ambient_temp_c,
            'estimated_dmi_kg': round(self.estimated_dmi_kg, 2),
            'net_energy_maint_mcal': round(self.net_energy_maint_mcal, 2),
            'net_energy_lact_mcal': round(self.net_energy_lact_mcal, 2),
            'total_net_energy_mcal': round(self.total_net_energy_mcal, 2),
            'crude_protein_req_g': round(self.crude_protein_req_g, 1),
            'estimated_water_req_litres': round(self.estimated_water_req_litres, 1),
            'equation_reference': self.equation_reference,
            'assumptions_notes': self.assumptions_notes,
            'assessment_status': self.assessment_status,
            'confidence_score': self.confidence_score,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class FeedIntakeEvent(db.Model):
    __tablename__ = 'feed_intake_events'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    station_id = db.Column(db.String(50), nullable=False)
    rfid_detected = db.Column(db.String(50), nullable=False)
    weight_before_kg = db.Column(db.Float, nullable=False)
    weight_after_kg = db.Column(db.Float, nullable=False)
    feed_disappearance_kg = db.Column(db.Float, nullable=False)
    feed_type_id = db.Column(db.Integer, db.ForeignKey('feed_types.id', ondelete='SET NULL'), nullable=True)
    feed_moisture_pct = db.Column(db.Float, default=12.0)
    estimated_dmi_consumed_kg = db.Column(db.Float, nullable=False)
    duration_seconds = db.Column(db.Integer, nullable=False)
    timestamp = db.Column(db.DateTime, nullable=False)
    sensor_id = db.Column(db.String(50), nullable=False)
    sensor_quality = db.Column(db.String(50), default='VALID')          # VALID, NOISY, CALIBRATION_ERROR, OUTLIER
    data_source = db.Column(db.String(30), default='SIMULATED')         # REAL_SENSOR, MANUAL_ENTRY, SIMULATED
    validation_flag = db.Column(db.String(50), default='VALID')         # VALID, SPILLAGE_SUSPECTED, NEGATIVE_DISCARDED, IMPOSSIBLE_WEIGHT
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    feed_type = db.relationship('FeedType', backref='intake_events')

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cow.cowcare_id if self.cow else None,
            'cow_name': self.cow.name if self.cow else None,
            'station_id': self.station_id,
            'rfid_detected': self.rfid_detected,
            'weight_before_kg': round(self.weight_before_kg, 3),
            'weight_after_kg': round(self.weight_after_kg, 3),
            'feed_disappearance_kg': round(self.feed_disappearance_kg, 3),
            'feed_type_name': self.feed_type.name if self.feed_type else 'Standard TMR',
            'feed_moisture_pct': self.feed_moisture_pct,
            'estimated_dmi_consumed_kg': round(self.estimated_dmi_consumed_kg, 3),
            'duration_seconds': self.duration_seconds,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'sensor_id': self.sensor_id,
            'sensor_quality': self.sensor_quality,
            'data_source': self.data_source,
            'validation_flag': self.validation_flag,
            'notes': self.notes
        }


class WaterIntakeEvent(db.Model):
    __tablename__ = 'water_intake_events'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    station_id = db.Column(db.String(50), nullable=False)
    rfid_detected = db.Column(db.String(50), nullable=False)
    volume_litres = db.Column(db.Float, nullable=False)
    duration_seconds = db.Column(db.Integer, default=60)
    timestamp = db.Column(db.DateTime, nullable=False)
    sensor_id = db.Column(db.String(50), nullable=False)
    sensor_status = db.Column(db.String(50), default='NORMAL')          # NORMAL, ERROR, DRIFT
    data_source = db.Column(db.String(30), default='SIMULATED')         # REAL_SENSOR, MANUAL_ENTRY, SIMULATED
    measurement_confidence = db.Column(db.String(20), default='HIGH')  # HIGH, MEDIUM, LOW
    validation_flag = db.Column(db.String(50), default='VALID')         # VALID, ANOMALY_EXCESS, ANOMALY_DEFICIT
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cow.cowcare_id if self.cow else None,
            'cow_name': self.cow.name if self.cow else None,
            'station_id': self.station_id,
            'rfid_detected': self.rfid_detected,
            'volume_litres': round(self.volume_litres, 2),
            'duration_seconds': self.duration_seconds,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'sensor_id': self.sensor_id,
            'sensor_status': self.sensor_status,
            'data_source': self.data_source,
            'measurement_confidence': self.measurement_confidence,
            'validation_flag': self.validation_flag,
            'notes': self.notes
        }


class BehaviouralObservation(db.Model):
    __tablename__ = 'behavioural_observations'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    observation_date = db.Column(db.Date, nullable=False)
    video_source_name = db.Column(db.String(150), nullable=True)
    feeding_zone_seconds = db.Column(db.Integer, default=0)
    drinking_zone_seconds = db.Column(db.Integer, default=0)
    observation_zone_seconds = db.Column(db.Integer, default=0)
    feeding_visits = db.Column(db.Integer, default=0)
    drinking_visits = db.Column(db.Integer, default=0)
    activity_index = db.Column(db.Float, default=1.0)
    tracking_confidence_pct = db.Column(db.Float, default=90.0)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'observation_date': self.observation_date.isoformat() if self.observation_date else None,
            'video_source_name': self.video_source_name,
            'feeding_zone_seconds': self.feeding_zone_seconds,
            'drinking_zone_seconds': self.drinking_zone_seconds,
            'observation_zone_seconds': self.observation_zone_seconds,
            'feeding_visits': self.feeding_visits,
            'drinking_visits': self.drinking_visits,
            'activity_index': round(self.activity_index, 2),
            'tracking_confidence_pct': self.tracking_confidence_pct,
            'notes': self.notes
        }


class AnomalyAlert(db.Model):
    __tablename__ = 'anomaly_alerts'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    cowcare_id = db.Column(db.String(50), nullable=False)
    observation_timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    triggering_metric = db.Column(db.String(100), nullable=False)
    baseline_value = db.Column(db.Float, nullable=True)
    observed_value = db.Column(db.Float, nullable=True)
    deviation_pct = db.Column(db.Float, nullable=True)
    rule_triggered = db.Column(db.String(100), nullable=False)
    rule_description = db.Column(db.Text, nullable=False)
    data_quality_info = db.Column(db.Text, nullable=True)
    recommended_action = db.Column(db.Text, nullable=False)
    assigned_vet_id = db.Column(db.Integer, db.ForeignKey('veterinarians.id', ondelete='SET NULL'), nullable=True)
    status = db.Column(db.String(50), default='REVIEW_REQUIRED')        # NORMAL, MONITOR, REVIEW_REQUIRED, URGENT_VETERINARY_REVIEW, EMERGENCY
    review_status = db.Column(db.String(50), default='OPEN')            # OPEN, ACKNOWLEDGED, REVIEWED, RESOLVED, DISMISSED
    vet_notes = db.Column(db.Text, nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    reviewed_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    assigned_vet = db.relationship('Veterinarian', backref='anomaly_alerts')
    reviewed_by = db.relationship('User', foreign_keys=[reviewed_by_id])

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cowcare_id,
            'cow_name': self.cow.name if self.cow else None,
            'owner_name': self.cow.owner.user.full_name if self.cow and self.cow.owner and self.cow.owner.user else 'N/A',
            'observation_timestamp': self.observation_timestamp.isoformat() if self.observation_timestamp else None,
            'triggering_metric': self.triggering_metric,
            'baseline_value': round(self.baseline_value, 2) if self.baseline_value is not None else None,
            'observed_value': round(self.observed_value, 2) if self.observed_value is not None else None,
            'deviation_pct': round(self.deviation_pct, 1) if self.deviation_pct is not None else None,
            'rule_triggered': self.rule_triggered,
            'rule_description': self.rule_description,
            'data_quality_info': self.data_quality_info,
            'recommended_action': self.recommended_action,
            'assigned_vet_id': self.assigned_vet_id,
            'vet_name': self.assigned_vet.user.full_name if self.assigned_vet and self.assigned_vet.user else 'Unassigned',
            'status': self.status,
            'review_status': self.review_status,
            'vet_notes': self.vet_notes,
            'reviewed_at': self.reviewed_at.isoformat() if self.reviewed_at else None,
            'reviewed_by_name': self.reviewed_by.full_name if self.reviewed_by else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Emergency(db.Model):
    __tablename__ = 'emergencies'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    cowcare_id = db.Column(db.String(50), nullable=False)
    triggered_by_user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='RESTRICT'), nullable=False)
    trigger_role = db.Column(db.String(50), nullable=False)
    emergency_type = db.Column(db.String(80), nullable=False)           # SEVERE_TRAUMA, ACUTE_BLOAT, DYSTOCIA_CALVING, SEVERE_MASTITIS, SUDDEN_PROSTRATION, RESPIRATORY_DISTRESS, OTHER
    description = db.Column(db.Text, nullable=False)
    location_facility = db.Column(db.String(150), nullable=True)
    location_pen = db.Column(db.String(50), nullable=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('owners.id', ondelete='RESTRICT'), nullable=False)
    assigned_vet_id = db.Column(db.Integer, db.ForeignKey('veterinarians.id', ondelete='SET NULL'), nullable=True)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    status = db.Column(db.String(50), default='CREATED')                # CREATED, NOTIFICATION_PENDING, NOTIFIED, ACKNOWLEDGED, VETERINARIAN_ASSIGNED, UNDER_REVIEW, RESOLVED, CANCELLED
    cancellation_reason = db.Column(db.Text, nullable=True)
    cancelled_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    acknowledged_at = db.Column(db.DateTime, nullable=True)
    acknowledged_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    resolved_at = db.Column(db.DateTime, nullable=True)
    resolved_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    resolution_notes = db.Column(db.Text, nullable=True)
    escalation_level = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    triggered_by = db.relationship('User', foreign_keys=[triggered_by_user_id])
    owner = db.relationship('Owner', foreign_keys=[owner_id])
    assigned_vet = db.relationship('Veterinarian', foreign_keys=[assigned_vet_id])
    acknowledged_by = db.relationship('User', foreign_keys=[acknowledged_by_id])
    resolved_by = db.relationship('User', foreign_keys=[resolved_by_id])
    cancelled_by = db.relationship('User', foreign_keys=[cancelled_by_id])
    notifications = db.relationship('EmergencyNotification', backref='emergency', lazy=True, cascade='all, delete-orphan')
    history = db.relationship('EmergencyStatusHistory', backref='emergency', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cowcare_id,
            'cow_name': self.cow.name if self.cow else None,
            'triggered_by_user_id': self.triggered_by_user_id,
            'triggered_by_name': self.triggered_by.full_name if self.triggered_by else 'Unknown',
            'trigger_role': self.trigger_role,
            'emergency_type': self.emergency_type,
            'description': self.description,
            'location_facility': self.location_facility or (self.cow.facility.name if self.cow and self.cow.facility else 'Unassigned Facility'),
            'location_pen': self.location_pen or (self.cow.pen.pen_number if self.cow and self.cow.pen else 'N/A'),
            'owner_id': self.owner_id,
            'owner_name': self.owner.user.full_name if self.owner and self.owner.user else 'N/A',
            'owner_phone': self.owner.emergency_phone if self.owner else 'N/A',
            'assigned_vet_id': self.assigned_vet_id,
            'vet_name': self.assigned_vet.user.full_name if self.assigned_vet and self.assigned_vet.user else 'Unassigned',
            'vet_phone': self.assigned_vet.emergency_phone if self.assigned_vet else 'N/A',
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'status': self.status,
            'cancellation_reason': self.cancellation_reason,
            'cancelled_by_name': self.cancelled_by.full_name if self.cancelled_by else None,
            'acknowledged_at': self.acknowledged_at.isoformat() if self.acknowledged_at else None,
            'acknowledged_by_name': self.acknowledged_by.full_name if self.acknowledged_by else None,
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None,
            'resolved_by_name': self.resolved_by.full_name if self.resolved_by else None,
            'resolution_notes': self.resolution_notes,
            'escalation_level': self.escalation_level,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'notifications_count': len(self.notifications)
        }


class EmergencyNotification(db.Model):
    __tablename__ = 'emergency_notifications'

    id = db.Column(db.Integer, primary_key=True)
    emergency_id = db.Column(db.Integer, db.ForeignKey('emergencies.id', ondelete='CASCADE'), nullable=False)
    recipient_user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    recipient_role = db.Column(db.String(50), nullable=False)
    recipient_name = db.Column(db.String(120), nullable=False)
    recipient_contact = db.Column(db.String(120), nullable=False)
    channel = db.Column(db.String(30), nullable=False)                  # IN_APP, EMAIL, SMS_WHATSAPP
    status = db.Column(db.String(30), default='PENDING')                # PENDING, SENT, DELIVERED, FAILED, CONFIG_MISSING
    error_message = db.Column(db.Text, nullable=True)
    sent_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    attempts = db.relationship('NotificationAttempt', backref='notification', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'emergency_id': self.emergency_id,
            'recipient_user_id': self.recipient_user_id,
            'recipient_role': self.recipient_role,
            'recipient_name': self.recipient_name,
            'recipient_contact': self.recipient_contact,
            'channel': self.channel,
            'status': self.status,
            'error_message': self.error_message,
            'sent_at': self.sent_at.isoformat() if self.sent_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'attempts': [a.to_dict() for a in self.attempts]
        }


class NotificationAttempt(db.Model):
    __tablename__ = 'notification_attempts'

    id = db.Column(db.Integer, primary_key=True)
    emergency_notification_id = db.Column(db.Integer, db.ForeignKey('emergency_notifications.id', ondelete='CASCADE'), nullable=False)
    attempt_number = db.Column(db.Integer, default=1)
    attempt_time = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(30), nullable=False)                   # SUCCESS, FAILED, UNCONFIGURED
    response_payload = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'emergency_notification_id': self.emergency_notification_id,
            'attempt_number': self.attempt_number,
            'attempt_time': self.attempt_time.isoformat() if self.attempt_time else None,
            'status': self.status,
            'response_payload': self.response_payload
        }


class EmergencyStatusHistory(db.Model):
    __tablename__ = 'emergency_status_history'

    id = db.Column(db.Integer, primary_key=True)
    emergency_id = db.Column(db.Integer, db.ForeignKey('emergencies.id', ondelete='CASCADE'), nullable=False)
    old_status = db.Column(db.String(50), nullable=True)
    new_status = db.Column(db.String(50), nullable=False)
    changed_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    changed_at = db.Column(db.DateTime, default=datetime.utcnow)

    changed_by = db.relationship('User')

    def to_dict(self):
        return {
            'id': self.id,
            'emergency_id': self.emergency_id,
            'old_status': self.old_status,
            'new_status': self.new_status,
            'changed_by_name': self.changed_by.full_name if self.changed_by else 'System',
            'notes': self.notes,
            'changed_at': self.changed_at.isoformat() if self.changed_at else None
        }


class VeterinaryConsultation(db.Model):
    __tablename__ = 'veterinary_consultations'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    vet_id = db.Column(db.Integer, db.ForeignKey('veterinarians.id', ondelete='RESTRICT'), nullable=False)
    consultation_date = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    symptoms_observed = db.Column(db.Text, nullable=False)
    clinical_findings = db.Column(db.Text, nullable=False)
    preliminary_assessment = db.Column(db.Text, nullable=False)
    treatment_plan = db.Column(db.Text, nullable=False)
    prescribed_medications = db.Column(db.Text, nullable=True)
    follow_up_date = db.Column(db.Date, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    vet = db.relationship('Veterinarian')

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cow.cowcare_id if self.cow else None,
            'vet_id': self.vet_id,
            'vet_name': self.vet.user.full_name if self.vet and self.vet.user else 'Unknown',
            'consultation_date': self.consultation_date.isoformat() if self.consultation_date else None,
            'symptoms_observed': self.symptoms_observed,
            'clinical_findings': self.clinical_findings,
            'preliminary_assessment': self.preliminary_assessment,
            'treatment_plan': self.treatment_plan,
            'prescribed_medications': self.prescribed_medications,
            'follow_up_date': self.follow_up_date.isoformat() if self.follow_up_date else None,
            'notes': self.notes
        }


class VaccinationRecord(db.Model):
    __tablename__ = 'vaccination_records'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    vaccine_name = db.Column(db.String(120), nullable=False)
    administered_date = db.Column(db.Date, nullable=False)
    next_due_date = db.Column(db.Date, nullable=True)
    administered_by = db.Column(db.String(120), nullable=True)
    batch_number = db.Column(db.String(80), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cow.cowcare_id if self.cow else None,
            'vaccine_name': self.vaccine_name,
            'administered_date': self.administered_date.isoformat() if self.administered_date else None,
            'next_due_date': self.next_due_date.isoformat() if self.next_due_date else None,
            'administered_by': self.administered_by,
            'batch_number': self.batch_number,
            'notes': self.notes
        }


class Appointment(db.Model):
    __tablename__ = 'appointments'

    id = db.Column(db.Integer, primary_key=True)
    cow_id = db.Column(db.Integer, db.ForeignKey('cows.id', ondelete='CASCADE'), nullable=False)
    requested_by_user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='RESTRICT'), nullable=False)
    vet_id = db.Column(db.Integer, db.ForeignKey('veterinarians.id', ondelete='RESTRICT'), nullable=False)
    appointment_date = db.Column(db.DateTime, nullable=False)
    reason = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), default='REQUESTED')             # REQUESTED, CONFIRMED, COMPLETED, CANCELLED
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    vet = db.relationship('Veterinarian')
    requested_by = db.relationship('User', foreign_keys=[requested_by_user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'cow_id': self.cow_id,
            'cowcare_id': self.cow.cowcare_id if self.cow else None,
            'cow_name': self.cow.name if self.cow else None,
            'requested_by_id': self.requested_by_user_id,
            'requested_by_name': self.requested_by.full_name if self.requested_by else None,
            'vet_id': self.vet_id,
            'vet_name': self.vet.user.full_name if self.vet and self.vet.user else None,
            'appointment_date': self.appointment_date.isoformat() if self.appointment_date else None,
            'reason': self.reason,
            'status': self.status,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class AuditLog(db.Model):
    __tablename__ = 'audit_logs'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    action = db.Column(db.String(100), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(45), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else 'System',
            'action': self.action,
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'details': self.details,
            'ip_address': self.ip_address,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
