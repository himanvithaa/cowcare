import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  Activity, ShieldAlert, HeartPulse, Utensils, Droplets,
  Calendar, Stethoscope, ArrowLeft, Printer, Download,
  Plus, AlertTriangle, CheckCircle2, AlertOctagon,
  Clock, LineChart as ChartIcon, FileText, ChevronRight
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import EmergencyModal from '../components/EmergencyModal';

export default function CowPassport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role, isVet, isAdmin, isStaff } = useAuth();

  const [passport, setPassport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals state
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [isBCSModalOpen, setIsBCSModalOpen] = useState(false);
  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false);
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);

  // Forms state
  const [bcsInput, setBcsInput] = useState(3.0);
  const [bcsNotes, setBcsNotes] = useState('');
  const [weightInput, setWeightInput] = useState(500);
  const [consultData, setConsultData] = useState({
    symptoms_observed: '',
    clinical_findings: '',
    preliminary_assessment: '',
    treatment_plan: '',
    prescribed_medications: '',
    follow_up_date: ''
  });

  const fetchPassport = async () => {
    setLoading(true);
    try {
      const data = await api.getCow(id);
      setPassport(data);
      if (data.cow) {
        setBcsInput(data.cow.current_bcs);
        setWeightInput(data.cow.current_weight_kg);
      }
    } catch (err) {
      setError(err.message || 'Failed to load health passport.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPassport();
  }, [id]);

  const handleBCSSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.recordBCS(id, {
        bcs_value: parseFloat(bcsInput),
        notes: bcsNotes,
        assessment_date: new Date().toISOString().split('T')[0]
      });
      setIsBCSModalOpen(false);
      setBcsNotes('');
      fetchPassport();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleWeightSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.recordWeight(id, {
        weight_kg: parseFloat(weightInput),
        recorded_date: new Date().toISOString().split('T')[0]
      });
      setIsWeightModalOpen(false);
      fetchPassport();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleConsultSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.addConsultation(id, consultData);
      setIsConsultModalOpen(false);
      fetchPassport();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDownloadCSV = async () => {
    try {
      const blob = await api.exportCowCSV(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cow_${passport?.cow?.cowcare_id}_health_report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download CSV: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-emerald-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Loading cow digital health passport...</p>
        </div>
      </div>
    );
  }

  if (error || !passport?.cow) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-slate-800">Passport Access Error</h2>
        <p className="text-xs text-slate-500 mt-1">{error || "Cow record could not be found."}</p>
        <button
          onClick={() => navigate('/cows')}
          className="mt-4 px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-semibold"
        >
          Back to Registry
        </button>
      </div>
    );
  }

  const { cow, bcs_history, weight_history, nutrition_history, consultations, vaccinations, alerts, emergencies } = passport;
  const latestNutrition = nutrition_history?.[0];

  // Chart data preparation
  const bcsChartData = (bcs_history || []).slice(0, 10).reverse().map(b => ({
    date: b.assessment_date,
    bcs: b.bcs_value
  }));

  const weightChartData = (weight_history || []).slice(0, 10).reverse().map(w => ({
    date: w.recorded_date,
    weight: w.weight_kg
  }));

  return (
    <div className="space-y-6">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <button
          onClick={() => navigate('/cows')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Registry</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Summary</span>
          </button>

          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsSOSOpen(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
            <span>TRIGGER SOS</span>
          </button>
        </div>
      </div>

      {/* Main Identity Banner Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200 shadow-xs">
            <img
              src={cow.photo_url || "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=300"}
              alt={cow.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {cow.cowcare_id}
              </span>
              <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                RFID: {cow.rfid_tag}
              </span>
              {cow.ear_tag && (
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  Ear: {cow.ear_tag}
                </span>
              )}
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                cow.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {cow.status}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl font-black text-slate-900">{cow.name || 'Registered Cow'}</h1>
              <span className="text-sm font-semibold text-slate-500">{cow.breed}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs border-t border-slate-100">
              <div>
                <p className="text-slate-400 font-medium uppercase text-[10px]">Owner</p>
                <p className="font-bold text-slate-800">{cow.owner_name}</p>
                <p className="text-[10px] text-slate-500">{cow.farm_name}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium uppercase text-[10px]">Assigned Vet</p>
                <p className="font-bold text-slate-800">{cow.vet_name}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium uppercase text-[10px]">Facility & Pen</p>
                <p className="font-bold text-slate-800">{cow.facility_name}</p>
                <p className="text-[10px] text-slate-500 font-semibold">{cow.pen_number}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium uppercase text-[10px]">Registered On</p>
                <p className="font-bold text-slate-800">{cow.registration_date}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: BCS & Weight Records vs Scientific Nutrition Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module 4: Body Condition Score (BCS) & Weight */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Body Condition Score (BCS)</h3>
              <p className="text-xs text-slate-400">Dairy 5-point scale (Edmonson & Ferguson reference)</p>
            </div>
            {(isAdmin || isVet || isStaff) && (
              <button
                onClick={() => setIsBCSModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-lg text-xs font-semibold cursor-pointer border border-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record BCS</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200/60">
            <div>
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Current Condition</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-slate-900">{cow.current_bcs}</span>
                <span className="text-xs text-slate-500">/ 5.00</span>
              </div>
            </div>

            <div className="text-right">
              <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold ${
                cow.current_bcs < 2.50 ? 'bg-amber-100 text-amber-800' :
                cow.current_bcs > 3.75 ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {cow.current_bcs < 2.50 ? 'Underconditioned (Deficit Risk)' :
                 cow.current_bcs > 3.75 ? 'Overconditioned (Adipose Risk)' : 'Ideal Condition'}
              </span>
              <p className="text-[10px] text-slate-400 mt-1">Target range: 3.00 to 3.50</p>
            </div>
          </div>

          {/* BCS History Chart */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bcsChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis domain={[1.0, 5.0]} ticks={[1.0, 2.0, 3.0, 4.0, 5.0]} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} />
                <Line type="monotone" dataKey="bcs" name="BCS Value" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <p className="text-[11px] text-slate-400 italic">
            * Note: BCS reflects body energy reserves and is not a standalone diagnosis of illness.
          </p>

          {/* Weight Snapshot */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">Body Weight:</p>
              <p className="text-lg font-bold text-slate-800">{cow.current_weight_kg} kg</p>
            </div>
            {(isAdmin || isVet || isStaff) && (
              <button
                onClick={() => setIsWeightModalOpen(true)}
                className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 cursor-pointer"
              >
                + Update Weight
              </button>
            )}
          </div>
        </div>

        {/* Module 5: Scientific Nutrition Requirement Engine */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Personalized Nutrition Requirements</h3>
              <p className="text-xs text-slate-400">Scientifically grounded NRC (2001) Dairy Equations</p>
            </div>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              latestNutrition?.assessment_status === 'OPTIMAL' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}>
              {latestNutrition?.assessment_status || 'OPTIMAL'}
            </span>
          </div>

          {latestNutrition ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <p className="text-slate-500 font-medium uppercase text-[10px]">Dry Matter Intake (DMI)</p>
                  <p className="text-2xl font-black text-emerald-900 mt-1">
                    {latestNutrition.estimated_dmi_kg} <span className="text-xs font-normal text-slate-600">kg/day</span>
                  </p>
                  <p className="text-[10px] text-emerald-700 mt-1">Based on 4% FCM & Body Mass</p>
                </div>

                <div className="p-3 bg-sky-50/60 rounded-xl border border-sky-100">
                  <p className="text-slate-500 font-medium uppercase text-[10px]">Estimated Drinking Water</p>
                  <p className="text-2xl font-black text-sky-900 mt-1">
                    {latestNutrition.estimated_water_req_litres} <span className="text-xs font-normal text-slate-600">L/day</span>
                  </p>
                  <p className="text-[10px] text-sky-700 mt-1">Murphy et al. (1983) formula</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-500 font-medium uppercase text-[10px]">Net Energy for Lactation (NEL)</p>
                  <p className="text-lg font-bold text-slate-800 mt-0.5">
                    {latestNutrition.total_net_energy_mcal} <span className="text-xs font-normal text-slate-500">Mcal/day</span>
                  </p>
                  <p className="text-[10px] text-slate-400">Maint: {latestNutrition.net_energy_maint_mcal} + Lact: {latestNutrition.net_energy_lact_mcal}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-500 font-medium uppercase text-[10px]">Crude Protein (CP)</p>
                  <p className="text-lg font-bold text-slate-800 mt-0.5">
                    {latestNutrition.crude_protein_req_g} <span className="text-xs font-normal text-slate-500">g/day</span>
                  </p>
                  <p className="text-[10px] text-slate-400">Dietary requirement</p>
                </div>
              </div>

              {/* Scientific Citation Box */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Equation Reference:</span>
                </p>
                <p className="text-slate-600 text-[11px] font-mono leading-relaxed">
                  {latestNutrition.equation_reference}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Assumptions: {latestNutrition.assumptions_notes}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">No calculated nutrition assessment recorded yet.</p>
          )}

          <button
            onClick={() => navigate('/nutrition')}
            className="w-full py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1"
          >
            <span>Open Nutrition Calculator & Rations</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Consultations & Treatments Section */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Veterinary Clinical Consultations & History</h3>
            <p className="text-xs text-slate-400">Exam findings, diagnoses, and authorized medical treatments</p>
          </div>
          {isVet && (
            <button
              onClick={() => setIsConsultModalOpen(true)}
              className="flex items-center gap-1 px-3 py-1 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Consultation</span>
            </button>
          )}
        </div>

        {consultations?.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No veterinary consultations recorded for this animal.</p>
        ) : (
          <div className="space-y-3">
            {consultations.map((c) => (
              <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{c.vet_name}</span>
                  <span className="text-slate-400 text-[11px]">{new Date(c.consultation_date).toLocaleDateString()}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <p><strong>Clinical Findings:</strong> {c.clinical_findings}</p>
                  <p><strong>Assessment:</strong> {c.preliminary_assessment}</p>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                  <p className="text-emerald-900 font-semibold">Treatment Plan: {c.treatment_plan}</p>
                  {c.prescribed_medications && (
                    <p className="text-[11px] text-slate-500 mt-0.5">Medications: {c.prescribed_medications}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <EmergencyModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        preselectedCowId={cow.id}
        onSubmitted={() => fetchPassport()}
      />

      {/* BCS Modal */}
      {isBCSModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Record Body Condition Score</h3>
            <p className="text-xs text-slate-500 mb-4">Dairy 5-point scale in 0.25 increments.</p>
            <form onSubmit={handleBCSSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">BCS Value (1.0 to 5.0) *</label>
                <input
                  type="number"
                  step="0.25"
                  min="1.0"
                  max="5.0"
                  required
                  value={bcsInput}
                  onChange={(e) => setBcsInput(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assessor Clinical Notes</label>
                <textarea
                  rows={2}
                  placeholder="Vertebrae sharpness, transverse processes, hook/pin bone fat cover..."
                  value={bcsNotes}
                  onChange={(e) => setBcsNotes(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsBCSModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Save Score</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Weight Modal */}
      {isWeightModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Record Body Weight</h3>
            <form onSubmit={handleWeightSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Weight in Kilograms (kg) *</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsWeightModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Save Weight</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Consult Modal */}
      {isConsultModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add Veterinary Consultation</h3>
            <p className="text-xs text-slate-500 mb-4">Official clinical examination record.</p>
            <form onSubmit={handleConsultSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Findings *</label>
                <textarea
                  rows={2}
                  required
                  value={consultData.clinical_findings}
                  onChange={(e) => setConsultData({ ...consultData, clinical_findings: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Preliminary Assessment *</label>
                <input
                  type="text"
                  required
                  value={consultData.preliminary_assessment}
                  onChange={(e) => setConsultData({ ...consultData, preliminary_assessment: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Plan *</label>
                <textarea
                  rows={2}
                  required
                  value={consultData.treatment_plan}
                  onChange={(e) => setConsultData({ ...consultData, treatment_plan: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prescribed Medications</label>
                <input
                  type="text"
                  value={consultData.prescribed_medications}
                  onChange={(e) => setConsultData({ ...consultData, prescribed_medications: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsConsultModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Submit Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
