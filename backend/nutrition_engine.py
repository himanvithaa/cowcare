"""
CowCare AI — Personalized Nutrition Requirement Engine
======================================================
Scientific Equations and Literature Sources:
1. National Research Council (NRC) (2001). "Nutrient Requirements of Dairy Cattle:
   Seventh Revised Edition". Washington, DC: The National Academies Press.
2. Murphy, M. R., Davis, C. L., & McCoy, G. C. (1983). "Factors Affecting Drinking
   Water Intake of Holstein Cows". Journal of Dairy Science, 66(3), 611-619.
3. Fox, D. G., Tylutki, T. P., Tedeschi, L. O., et al. (2004). "The Cornell Net
   Carbohydrate and Protein System model for evaluating herd nutrition and nutrient
   excretion". Animal Feed Science and Technology, 112(1-4), 29-78.

Assumptions & Scientific Constraints:
- DMI formulas apply to Bos taurus dairy cattle under standard management.
- Equations assume standard milk composition: 3.8% fat, 3.2% true protein, 4.8% lactose.
- Ambient temperatures above 20°C incur heat stress evaporative drinking water demand.
- BCS is evaluated on the 5-point scale (Edmonson et al., 1989; Ferguson et al., 1994).
  BCS modifies energy balance allowances, but is NOT the sole determinant of rations.
"""

import math
from typing import Dict, Any, Optional

REFERENCE_CITATION = "NRC (2001) Nutrient Requirements of Dairy Cattle (7th rev. ed.) & Murphy et al. (1983) J Dairy Sci"

def calculate_nutritional_requirements(
    body_weight_kg: float,
    bcs: float,
    lactation_status: str = 'LACTATING',
    daily_milk_production_litres: float = 0.0,
    days_pregnant: int = 0,
    days_in_milk: int = 120,
    ambient_temp_c: float = 20.0,
    milk_fat_pct: float = 3.8
) -> Dict[str, Any]:
    """
    Computes evidence-based daily dry matter intake (DMI), net energy (NE_L),
    crude protein (CP), and drinking water requirements.

    Returns structured requirements with equation citations, scientific assumptions,
    and confidence scores.
    """
    notes = []
    confidence = 1.0

    # 1. Validation of biological parameters
    if body_weight_kg < 150.0 or body_weight_kg > 1100.0:
        notes.append(f"Warning: Body weight {body_weight_kg} kg is outside typical adult/heifer range (150-1100 kg).")
        confidence -= 0.2
    
    if bcs < 1.0 or bcs > 5.0:
        notes.append(f"Warning: BCS {bcs} is outside standard 1.0-5.0 range.")
        confidence -= 0.2

    # 2. 4% Fat-Corrected Milk (FCM) Calculation (Gaines, 1928 / NRC 2001)
    # FCM (kg/d) = 0.4 * Milk + 15 * (Fat% / 100) * Milk
    # 1 Litre cow milk ~ 1.03 kg
    milk_kg = daily_milk_production_litres * 1.03
    fcm_4pct = (0.4 * milk_kg) + (15.0 * (milk_fat_pct / 100.0) * milk_kg)

    # 3. Dry Matter Intake (DMI) Calculation (NRC 2001 Eq 1-2)
    # For Lactating Cows:
    # DMI (kg/d) = (0.0375 * FCM + 0.0192 * BW) * [1 - exp(-0.192 * (WOL + 3.67))]
    # where WOL is weeks of lactation (DIM / 7).
    weeks_of_lactation = max(1.0, days_in_milk / 7.0)
    lag_factor = 1.0 - math.exp(-0.192 * (weeks_of_lactation + 3.67))

    is_lactating = (lactation_status.upper() == 'LACTATING' and daily_milk_production_litres > 0.0)

    if is_lactating:
        # NRC (2001) Eq 1-2: DMI = (0.372 * 4%FCM + 0.0968 * BW^0.75) * [1 - exp(-0.192 * (WOL + 3.67))]
        metabolic_bw = math.pow(body_weight_kg, 0.75)
        raw_dmi = ((0.372 * fcm_4pct) + (0.0968 * metabolic_bw)) * lag_factor
        eq_dmi_desc = "NRC (2001) Eq 1-2: DMI = (0.372 * 4%FCM + 0.0968 * BW^0.75) * [1 - exp(-0.192 * (WOL + 3.67))]"
    else:
        # Dry Cow / Heifer baseline: approx 1.97% of body weight (NRC 2001 close-up/far-off dry cow model)
        # In late gestation (> 220 days), intake drops by approx 10-20% (NRC 2001).
        late_gestation_factor = 0.85 if days_pregnant > 220 else 1.0
        raw_dmi = (0.0197 * body_weight_kg) * late_gestation_factor
        eq_dmi_desc = "NRC (2001) Dry Cow Model: DMI = 0.0197 * BW * Gestation_Factor"

    # BCS Appetite Correction (Ferguson et al., 1994)
    # Obese cows (BCS > 3.75) experience reduced voluntary intake due to adipose lipolysis & hepatic signals.
    # Emaciated cows (BCS < 2.50) have lower capacity or potential metabolic strain.
    bcs_factor = 1.0
    if bcs > 3.75:
        bcs_factor = max(0.90, 1.0 - ((bcs - 3.75) * 0.08))
        notes.append(f"BCS {bcs} indicates excessive body fat; DMI capacity dampened by {round((1-bcs_factor)*100, 1)}% (lipostatic inhibition).")
    elif bcs < 2.25:
        notes.append(f"BCS {bcs} indicates severe underconditioning (<2.25); ration energy density must be adjusted to restore body reserves safely.")

    estimated_dmi_kg = max(4.0, raw_dmi * bcs_factor)

    # 4. Net Energy for Lactation & Maintenance (NEL Mcal/day) (NRC 2001)
    # NE_M (Mcal/day) = 0.080 * BW^0.75 (Metabolic Body Weight, Kleiber 1961 / NRC 2001)
    metabolic_bw = math.pow(body_weight_kg, 0.75)
    ne_maint_mcal = 0.080 * metabolic_bw

    # NE for Milk: approx 0.70 Mcal per kg of 3.8% fat milk (NRC 2001 Chapter 2)
    # NE_L_milk = milk_kg * [0.0929 * Fat% + 0.0547 * Protein% + 0.0395 * Lactose%] ~ 0.70 Mcal/kg
    ne_lact_mcal = milk_kg * 0.70 if is_lactating else 0.0

    # Pregnancy energy allowance for fetus and gravid uterus (NRC 2001 Eq 2-4):
    # Negligible until 190 days; +2.5 to +3.5 Mcal/d between 210-280 days.
    ne_preg_mcal = 0.0
    if days_pregnant >= 210:
        ne_preg_mcal = 2.8
        notes.append(f"Gestation day {days_pregnant}: Added +2.8 Mcal/day NEL for fetal and gravid uterine development (NRC 2001).")

    # Body reserve adjustment:
    # If thin (BCS < 2.75) and not early lactation, target +1.5 Mcal/day for tissue gain.
    # If fat (BCS > 3.75) and early lactation, cow will mobilize adipose tissue.
    ne_bcs_adj = 0.0
    if bcs < 2.75 and not is_lactating:
        ne_bcs_adj = 1.2
        notes.append("Added +1.2 Mcal/day energy target to safely restore body reserves.")

    total_net_energy_mcal = ne_maint_mcal + ne_lact_mcal + ne_preg_mcal + ne_bcs_adj

    # 5. Crude Protein Requirement (CP g/day) (NRC 2001)
    # Maintenance CP ~ 4.1 * BW^0.5 (endogenous urinary + metabolic fecal + scurf)
    # Milk CP: 1 kg milk ~ 32g true protein -> with efficiency ~ 0.67, requires ~ 90g dietary CP per kg milk.
    cp_maint_g = 4.1 * math.pow(body_weight_kg, 0.5) * 20.0  # scaled to dietary CP (~400-600g/d)
    cp_milk_g = milk_kg * 88.0 if is_lactating else 0.0
    cp_preg_g = 220.0 if days_pregnant >= 210 else 0.0
    total_cp_g = cp_maint_g + cp_milk_g + cp_preg_g

    # 6. Estimated Free Water Intake (FWI) (Murphy et al., 1983; NRC 2001 Chapter 10)
    # For Lactating Cows (Murphy et al. 1983):
    # FWI (L/d) = 15.99 + (1.58 * DMI) + (0.90 * Milk_kg) + (0.05 * Na_g) + (1.20 * Temp_C)
    # Assuming baseline dietary Na = 35g/d and temp response threshold:
    effective_temp = max(10.0, ambient_temp_c)
    if is_lactating:
        estimated_water_l = 15.99 + (1.58 * estimated_dmi_kg) + (0.90 * milk_kg) + (0.05 * 35.0) + (1.20 * (effective_temp - 10.0))
    else:
        # Non-lactating / dry cow water equation (NRC 2001 / Winchester and Morris 1956):
        # FWI (L/d) = -26.12 + (0.08 * BW) + (2.47 * DMI) + (0.42 * Temp_C)
        estimated_water_l = -26.12 + (0.08 * body_weight_kg) + (2.47 * estimated_dmi_kg) + (0.42 * effective_temp)
        estimated_water_l = max(25.0, estimated_water_l)

    # Temperature alert
    if ambient_temp_c >= 26.0:
        notes.append(f"High ambient temperature ({ambient_temp_c}°C): Elevated water intake required to support evaporative heat dissipation.")

    # 7. Overall Assessment Status
    assessment_status = 'OPTIMAL'
    if confidence < 0.8:
        assessment_status = 'REQUIRES_REVIEW'
    elif bcs < 2.0 or bcs > 4.25:
        assessment_status = 'REQUIRES_REVIEW'

    return {
        'body_weight_kg': round(body_weight_kg, 2),
        'bcs': round(bcs, 2),
        'milk_yield_kg': round(milk_kg, 2),
        'days_in_milk': days_in_milk,
        'ambient_temp_c': round(ambient_temp_c, 1),
        'estimated_dmi_kg': round(estimated_dmi_kg, 2),
        'net_energy_maint_mcal': round(ne_maint_mcal, 2),
        'net_energy_lact_mcal': round(ne_lact_mcal, 2),
        'total_net_energy_mcal': round(total_net_energy_mcal, 2),
        'crude_protein_req_g': round(total_cp_g, 1),
        'estimated_water_req_litres': round(estimated_water_l, 1),
        'equation_reference': REFERENCE_CITATION,
        'assumptions_notes': " | ".join(notes) if notes else "Standard physiological assumptions met; feed composition 88% DM assumed.",
        'assessment_status': assessment_status,
        'confidence_score': round(max(0.4, confidence), 2),
        'limitations_statement': (
            "This assessment represents an evidence-based biological requirement estimate. "
            "It must not be treated as a definitive clinical diagnosis or sole feeding prescription. "
            "Field rations must be verified by a certified livestock nutritionist or licensed veterinarian."
        )
    }


def compare_intake_to_requirement(
    measured_dmi_kg: Optional[float],
    measured_water_litres: Optional[float],
    requirement: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Compares measured intake against calculated nutritional requirement.
    Clearly marks missing or unmeasured variables.
    """
    req_dmi = requirement.get('estimated_dmi_kg', 0.0)
    req_water = requirement.get('estimated_water_req_litres', 0.0)

    result = {
        'dmi_status': 'UNRECORDED',
        'dmi_deviation_pct': None,
        'water_status': 'UNRECORDED',
        'water_deviation_pct': None,
        'flags': []
    }

    if measured_dmi_kg is not None and req_dmi > 0:
        dmi_dev = ((measured_dmi_kg - req_dmi) / req_dmi) * 100.0
        result['dmi_deviation_pct'] = round(dmi_dev, 1)
        if dmi_dev < -25.0:
            result['dmi_status'] = 'DEFICIT_SEVERE'
            result['flags'].append("Feed intake is >25% below estimated biological requirement.")
        elif dmi_dev < -10.0:
            result['dmi_status'] = 'DEFICIT_MILD'
            result['flags'].append("Feed intake is 10-25% below estimated biological requirement.")
        elif dmi_dev > 25.0:
            result['dmi_status'] = 'EXCESS_CHECK'
            result['flags'].append("Observed feed intake exceeds requirement by >25% (check spillage or group feeding).")
        else:
            result['dmi_status'] = 'NORMAL'

    if measured_water_litres is not None and req_water > 0:
        water_dev = ((measured_water_litres - req_water) / req_water) * 100.0
        result['water_deviation_pct'] = round(water_dev, 1)
        if water_dev < -35.0:
            result['water_status'] = 'DEFICIT_SEVERE'
            result['flags'].append("Recorded water intake is severely below requirement (>35% deficit).")
        elif water_dev < -15.0:
            result['water_status'] = 'DEFICIT_MILD'
        elif water_dev > 40.0:
            result['water_status'] = 'HIGH'
        else:
            result['water_status'] = 'NORMAL'

    return result
