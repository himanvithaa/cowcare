"""
CowCare AI — Sensor Simulator & Intake Validation Pipeline
==========================================================
Simulates realistic automated RFID feed bunks and smart water flow meters.
Provides complete validation for:
- Negative weight disappearance (refill during feeding)
- Spillage detection (>12kg in single short duration visit)
- Sensor noise / out of bounds
- Clear labelling: DATA_SOURCE = 'SIMULATED' (or 'MANUAL_ENTRY' / 'REAL_SENSOR')
"""

import random
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from backend.models import db, Cow, FeedType, FeedIntakeEvent, WaterIntakeEvent

class SensorPipeline:
    """
    Validates, processes, and stores incoming feeding and drinking sensor events.
    """

    @staticmethod
    def validate_feed_event(
        cow_id: int,
        rfid_tag: str,
        station_id: str,
        weight_before_kg: float,
        weight_after_kg: float,
        duration_seconds: int,
        feed_type_id: Optional[int] = None,
        moisture_pct: float = 12.0,
        sensor_id: str = "BUNK-SN-01",
        data_source: str = "SIMULATED",
        timestamp: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validates feed event physics and creates a structured record.
        """
        if timestamp is None:
            timestamp = datetime.utcnow()

        disappearance = weight_before_kg - weight_after_kg
        validation_flag = "VALID"
        sensor_quality = "VALID"
        notes = []

        # 1. Negative disappearance (weight after is greater than weight before - trough refilled)
        if disappearance < 0:
            validation_flag = "NEGATIVE_DISCARDED"
            sensor_quality = "CALIBRATION_ERROR"
            notes.append("Negative disappearance detected: Trough likely refilled during animal visit.")
            disappearance = 0.0

        # 2. Impossible weight change (e.g. cow ate 30 kg in 3 minutes)
        elif disappearance > 18.0:
            validation_flag = "IMPOSSIBLE_WEIGHT"
            sensor_quality = "OUTLIER"
            notes.append(f"Disappearance ({round(disappearance, 2)} kg) exceeds biological limit for a single meal.")

        # 3. Spillage detection: rapid disappearance with short duration
        elif duration_seconds < 90 and disappearance > 5.0:
            validation_flag = "SPILLAGE_SUSPECTED"
            sensor_quality = "NOISY"
            notes.append(f"High disappearance ({round(disappearance, 2)} kg) in short window ({duration_seconds}s) suggests feed knock-out/spillage.")

        # 4. Calculate Dry Matter Intake from disappearance:
        # DMI = As-Fed Disappearance * ((100 - Moisture%) / 100)
        dm_multiplier = max(0.1, (100.0 - moisture_pct) / 100.0)
        estimated_dmi = max(0.0, disappearance * dm_multiplier)

        return {
            'cow_id': cow_id,
            'station_id': station_id,
            'rfid_detected': rfid_tag,
            'weight_before_kg': round(weight_before_kg, 3),
            'weight_after_kg': round(weight_after_kg, 3),
            'feed_disappearance_kg': round(disappearance, 3),
            'feed_type_id': feed_type_id,
            'feed_moisture_pct': round(moisture_pct, 1),
            'estimated_dmi_consumed_kg': round(estimated_dmi, 3),
            'duration_seconds': duration_seconds,
            'timestamp': timestamp,
            'sensor_id': sensor_id,
            'sensor_quality': sensor_quality,
            'data_source': data_source,
            'validation_flag': validation_flag,
            'notes': " | ".join(notes) if notes else "Verified clean feeding event."
        }

    @staticmethod
    def validate_water_event(
        cow_id: int,
        rfid_tag: str,
        station_id: str,
        volume_litres: float,
        duration_seconds: int = 60,
        sensor_id: str = "FLOW-SN-01",
        data_source: str = "SIMULATED",
        timestamp: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validates water meter reading.
        """
        if timestamp is None:
            timestamp = datetime.utcnow()

        validation_flag = "VALID"
        confidence = "HIGH"
        status = "NORMAL"
        notes = []

        if volume_litres < 0:
            volume_litres = 0.0
            status = "ERROR"
            confidence = "LOW"
            validation_flag = "NEGATIVE_DISCARDED"
            notes.append("Negative flow reading reported by sensor.")
        elif volume_litres > 35.0:  # Rare for single continuous drinking event
            validation_flag = "ANOMALY_EXCESS"
            confidence = "MEDIUM"
            notes.append(f"High single-visit drinking volume ({volume_litres} L); inspect for trough leak or multiple animals.")
        elif volume_litres < 0.2:
            confidence = "LOW"
            notes.append("Minimal water contact (<0.2 L).")

        return {
            'cow_id': cow_id,
            'station_id': station_id,
            'rfid_detected': rfid_tag,
            'volume_litres': round(volume_litres, 2),
            'duration_seconds': duration_seconds,
            'timestamp': timestamp,
            'sensor_id': sensor_id,
            'sensor_status': status,
            'data_source': data_source,
            'measurement_confidence': confidence,
            'validation_flag': validation_flag,
            'notes': " | ".join(notes) if notes else "Verified water flow reading."
        }


def generate_simulated_readings_for_cow(cow: Cow, days_back: int = 7) -> Dict[str, int]:
    """
    Generates realistic simulated RFID feeding and drinking events for a cow over past days.
    Explicitly tags data_source = 'SIMULATED'.
    """
    default_feed = FeedType.query.first()
    feed_id = default_feed.id if default_feed else None

    feed_count = 0
    water_count = 0
    now = datetime.utcnow()

    # Determine baseline consumption targets based on cow's weight and milk yield
    target_dmi_daily = 0.03 * cow.current_weight_kg + 0.3 * (cow.daily_milk_production_litres or 0)
    target_water_daily = 30.0 + 1.8 * target_dmi_daily + 1.2 * (cow.daily_milk_production_litres or 0)

    for d in range(days_back, -1, -1):
        day_date = (now - timedelta(days=d)).date()
        
        # 6 to 9 feeding events per day
        daily_meals = random.randint(6, 9)
        kg_per_meal = target_dmi_daily / (daily_meals * 0.88)  # converted to as-fed

        for meal_idx in range(daily_meals):
            meal_time = datetime.combine(day_date, datetime.min.time()) + timedelta(
                hours=random.randint(5, 22),
                minutes=random.randint(0, 59)
            )
            weight_before = round(random.uniform(25.0, 45.0), 3)
            # Add small biological variation
            disappearance = max(0.5, round(random.gauss(kg_per_meal, 0.4), 3))
            weight_after = round(weight_before - disappearance, 3)
            duration = random.randint(180, 1200)

            event_dict = SensorPipeline.validate_feed_event(
                cow_id=cow.id,
                rfid_tag=cow.rfid_tag,
                station_id=f"BUNK-{random.randint(1, 4):02d}",
                weight_before_kg=weight_before,
                weight_after_kg=weight_after,
                duration_seconds=duration,
                feed_type_id=feed_id,
                moisture_pct=12.0,
                sensor_id=f"BUNK-SENSOR-{random.randint(101, 108)}",
                data_source="SIMULATED",
                timestamp=meal_time
            )

            feed_event = FeedIntakeEvent(**event_dict)
            db.session.add(feed_event)
            feed_count += 1

        # 4 to 8 drinking visits per day
        drink_events = random.randint(4, 8)
        litres_per_drink = target_water_daily / drink_events

        for drink_idx in range(drink_events):
            drink_time = datetime.combine(day_date, datetime.min.time()) + timedelta(
                hours=random.randint(5, 23),
                minutes=random.randint(0, 59)
            )
            volume = max(2.0, round(random.gauss(litres_per_drink, 2.5), 2))
            drink_duration = random.randint(30, 180)

            water_dict = SensorPipeline.validate_water_event(
                cow_id=cow.id,
                rfid_tag=cow.rfid_tag,
                station_id=f"TROUGH-{random.randint(1, 3):02d}",
                volume_litres=volume,
                duration_seconds=drink_duration,
                sensor_id=f"FLOW-{random.randint(201, 206)}",
                data_source="SIMULATED",
                timestamp=drink_time
            )

            water_event = WaterIntakeEvent(**water_dict)
            db.session.add(water_event)
            water_count += 1

    db.session.commit()
    return {'feed_events_created': feed_count, 'water_events_created': water_count}
