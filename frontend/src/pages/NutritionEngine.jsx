import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  Utensils, Droplets, BookOpen, Calculator, Sparkles,
  Info, CheckCircle, AlertTriangle, ArrowRight, Save
} from 'lucide-react';

export default function NutritionEngine() {
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState('');

  // Calculation parameters
  const [bodyWeight, setBodyWeight] = useState(600);
  const [bcs, setBcs] = useState(3.25);
  const [lactationStatus, setLactationStatus] = useState('LACTATING');
  const [milkYield, setMilkYield] = useState(28.0);
  const [daysPregnant, setDaysPregnant] = useState(0);
  const [daysInMilk, setDaysInMilk] = useState(120);
  const [ambientTemp, setAmbientTemp] = useState(21.0);

  const [assessment, setAssessment] = useState(null);
  const [feedTypes, setFeedTypes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    Promise.all([api.getCows(), api.getFeedTypes()]).then(([cRes, fRes]) => {
      setCows(cRes.cows || []);
      setFeedTypes(fRes.feed_types || []);
      if (cRes.cows?.length > 0) {
        handleSelectCow(cRes.cows[0]);
      }
    }).catch(() => {});
  }, []);

  const handleSelectCow = (cow) => {
    setSelectedCowId(cow.id);
    setBodyWeight(cow.current_weight_kg || 600);
    setBcs(cow.current_bcs || 3.0);
    setLactationStatus(cow.lactation_status || 'LACTATING');
    setMilkYield(cow.daily_milk_production_litres || 0);
    setDaysPregnant(cow.days_pregnant || 0);
  };

  const handleCalculate = async () => {
    setSaveSuccess(false);
    if (!selectedCowId) {
      alert("Please select a cow to evaluate.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.calculateNutrition(selectedCowId, {
        body_weight_kg: parseFloat(bodyWeight),
        bcs: parseFloat(bcs),
        daily_milk_production_litres: parseFloat(milkYield),
        days_pregnant: parseInt(daysPregnant),
        ambient_temp_c: parseFloat(ambientTemp)
      });
      setAssessment(res.details || res.assessment);
      setSaveSuccess(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Personalized Nutrition Requirement Engine</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Documented dairy cattle biological equations (NRC 2001 & Murphy et al. 1983).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Parameters Form */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 lg:col-span-1">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="w-5 h-5 text-emerald-800" />
            <h3 className="text-sm font-bold text-slate-900">Physiological Inputs</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Animal *</label>
            <select
              value={selectedCowId}
              onChange={(e) => {
                const c = cows.find(cow => cow.id === parseInt(e.target.value));
                if (c) handleSelectCow(c);
              }}
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white"
            >
              {cows.map(c => (
                <option key={c.id} value={c.id}>
                  {c.cowcare_id} - {c.name || 'Unnamed'} ({c.breed})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Body Weight (kg)</label>
              <input
                type="number"
                step="5"
                value={bodyWeight}
                onChange={(e) => setBodyWeight(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">BCS (1 - 5 scale)</label>
              <input
                type="number"
                step="0.25"
                min="1.0"
                max="5.0"
                value={bcs}
                onChange={(e) => setBcs(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lactation Status</label>
              <select
                value={lactationStatus}
                onChange={(e) => setLactationStatus(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50"
              >
                <option value="LACTATING">LACTATING</option>
                <option value="DRY">DRY</option>
                <option value="HEIFER">HEIFER</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Milk Yield (L/day)</label>
              <input
                type="number"
                step="0.5"
                value={milkYield}
                onChange={(e) => setMilkYield(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Days Pregnant</label>
              <input
                type="number"
                value={daysPregnant}
                onChange={(e) => setDaysPregnant(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ambient Temp (°C)</label>
              <input
                type="number"
                step="0.5"
                value={ambientTemp}
                onChange={(e) => setAmbientTemp(e.target.value)}
                className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5"
              />
            </div>
          </div>

          <button
            onClick={handleCalculate}
            disabled={saving}
            className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Calculating...' : 'Compute & Save Assessment'}</span>
          </button>

          {saveSuccess && (
            <p className="text-xs text-emerald-700 font-semibold text-center flex items-center justify-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Assessment calculated and stored in database.
            </p>
          )}
        </div>

        {/* Calculation Output & Scientific Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Estimated Nutritional Requirements</h3>
              <p className="text-xs text-slate-400">Validated biological targets derived from inputs</p>
            </div>
            {assessment && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                Confidence: {Math.round((assessment.confidence_score || 0.95) * 100)}%
              </span>
            )}
          </div>

          {assessment ? (
            <div className="space-y-5">
              {/* Main Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200/80">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Required DMI</p>
                  <p className="text-2xl font-black text-emerald-950 mt-1">{assessment.estimated_dmi_kg} <span className="text-xs font-normal">kg/d</span></p>
                  <p className="text-[10px] text-emerald-700 mt-1">Dry Matter Intake</p>
                </div>

                <div className="p-4 bg-sky-50 rounded-xl border border-sky-200/80">
                  <p className="text-[10px] font-bold text-sky-800 uppercase tracking-wider">Required Water</p>
                  <p className="text-2xl font-black text-sky-950 mt-1">{assessment.estimated_water_req_litres} <span className="text-xs font-normal">L/d</span></p>
                  <p className="text-[10px] text-sky-700 mt-1">Free Drinking Water</p>
                </div>

                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200/80">
                  <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Total Net Energy</p>
                  <p className="text-2xl font-black text-amber-950 mt-1">{assessment.total_net_energy_mcal} <span className="text-xs font-normal">Mcal</span></p>
                  <p className="text-[10px] text-amber-700 mt-1">NEL Target (Maint+Milk)</p>
                </div>

                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200/80">
                  <p className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Crude Protein</p>
                  <p className="text-2xl font-black text-purple-950 mt-1">{assessment.crude_protein_req_g} <span className="text-xs font-normal">g/d</span></p>
                  <p className="text-[10px] text-purple-700 mt-1">Metabolizable CP</p>
                </div>
              </div>

              {/* Energy Breakdown */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Energy Breakdown (Mcal/day):</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500">Maintenance Energy ($NE_M$):</span>
                    <p className="font-bold text-slate-800">{assessment.net_energy_maint_mcal} Mcal/d</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Lactation Energy ($NE_L$):</span>
                    <p className="font-bold text-slate-800">{assessment.net_energy_lact_mcal} Mcal/d</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Assessment Status:</span>
                    <p className="font-bold text-emerald-700">{assessment.assessment_status}</p>
                  </div>
                </div>
              </div>

              {/* Documented Equations & Assumptions */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                  <BookOpen className="w-4 h-4 text-emerald-800" />
                  <span>Documented Literature Source & Formula:</span>
                </div>
                <p className="font-mono text-[11px] text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                  {assessment.equation_reference}
                </p>
                <p className="text-slate-600">
                  <strong>Physiological Assumptions:</strong> {assessment.assumptions_notes}
                </p>
              </div>

              {/* Mandatory Caveats */}
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <Info className="w-4 h-4 text-amber-700" />
                  <span>Scientific Limitation & Diagnostic Caveat:</span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  {assessment.limitations_statement || (
                    "This engine computes biological nutrient requirements based on peer-reviewed reference models. It does not replace clinical on-site feed ration analysis or veterinary prescription. Field rations must be validated by a certified animal nutritionist."
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <Utensils className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold">Select an animal and click 'Compute & Save Assessment'.</p>
              <p className="text-xs">Results will render with complete biological formulas and citations.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
