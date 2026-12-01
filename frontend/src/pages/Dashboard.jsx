import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  Activity, ShieldAlert, AlertTriangle, Utensils, Droplets,
  Calendar, Stethoscope, ChevronRight, CheckCircle2,
  Clock, TrendingUp, Sparkles, RefreshCw, Eye
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import EmergencyModal from '../components/EmergencyModal';

export default function Dashboard() {
  const { user, role, isAdmin, isVet, isOwner, isStaff } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [cows, setCows] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [selectedCowForSOS, setSelectedCowForSOS] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [sRes, cRes, cowsRes, alertsRes, emRes] = await Promise.all([
        api.getDashboardStats(),
        api.getDashboardCharts(),
        api.getCows(),
        api.getAnomalies('limit=5'),
        api.getEmergencies('status=CREATED,NOTIFICATION_PENDING,NOTIFIED,ACKNOWLEDGED')
      ]);

      setStats(sRes);
      setCharts(cRes);
      setCows(cowsRes.cows || []);
      setRecentAlerts(alertsRes.alerts || []);
      setEmergencies(emRes.emergencies || []);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [role]);

  const handleAcknowledge = async (id) => {
    try {
      await api.acknowledgeSOS(id, { notes: `Acknowledged from dashboard by ${user.full_name}` });
      fetchDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-500">Loading livestock monitoring telemetry...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {role?.replace('_', ' ')} PORTAL
            </span>
            <span className="text-xs text-slate-400">• Real-Time DB Live Data</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Welcome back, {user?.full_name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isOwner && "Monitor your cattle health passports, milk yields, and nutritional balances."}
            {isVet && "Review assigned herds, triage clinical alerts, and manage emergency incidents."}
            {isAdmin && "Overall herd telemetry, monitoring facilities, intake analytics, and SOS supervision."}
            {isStaff && "Station feed tracking, RFID tag verification, and physical observation records."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Telemetry</span>
          </button>
          <button
            onClick={() => { setSelectedCowForSOS(null); setIsSOSOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 animate-pulse" />
            <span>TRIGGER SOS</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Registered Cows</p>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              🐄
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{stats?.total_registered_cows ?? 0}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {stats?.active_monitoring_cases ?? 0} active monitoring
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Monitored Today</p>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-2">{stats?.cows_monitored_today ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Logged RFID feeding events</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Intake Deviations</p>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-amber-600 mt-2">{stats?.cows_with_intake_deviations ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Requiring feeding audit</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-rose-100 shadow-2xs bg-gradient-to-br from-white to-rose-50/30">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Active SOS Alerts</p>
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-rose-700 mt-2">{stats?.active_emergencies ?? 0}</p>
          <p className="text-xs text-rose-600 font-semibold mt-1">
            {stats?.unacknowledged_emergencies ?? 0} unacknowledged
          </p>
        </div>
      </div>

      {/* Active Emergencies Incident Panel (If any active) */}
      {emergencies.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-200 shadow-sm overflow-hidden">
          <div className="bg-rose-50 px-6 py-4 border-b border-rose-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
              <h3 className="font-bold text-rose-900 text-sm sm:text-base">
                Critical Emergency SOS Incidents Requiring Attention ({emergencies.length})
              </h3>
            </div>
            <button
              onClick={() => navigate('/emergencies')}
              className="text-xs font-bold text-rose-700 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
            >
              Control Room <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {emergencies.map((em) => (
              <div key={em.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-xs">
                      {em.emergency_type.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">CowCare ID: {em.cowcare_id}</span>
                    <span className="text-xs text-slate-400">• {new Date(em.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-sm text-slate-700 font-medium">{em.description}</p>
                  <p className="text-xs text-slate-500">
                    Location: <strong>{em.location_facility} ({em.location_pen})</strong> | Owner: {em.owner_name} | Assigned Vet: {em.vet_name}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {em.status !== 'ACKNOWLEDGED' && (isVet || isAdmin) && (
                    <button
                      onClick={() => handleAcknowledge(em.id)}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Acknowledge
                    </button>
                  )}
                  <button
                    onClick={() => navigate(`/emergencies/${em.id}`)}
                    className="px-3 py-1.5 border border-slate-300 hover:bg-white text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Incident Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 7-Day Average DMI & Water Intake Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day Herd Intake Trends</h3>
              <p className="text-xs text-slate-400">Average Dry Matter Intake (kg) & Drinking Water (L)</p>
            </div>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              Live Sensor Aggregation
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts?.intake_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" orientation="left" stroke="#166534" tick={{ fontSize: 11 }} label={{ value: 'DMI (kg)', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#166534' }} />
                <YAxis yAxisId="right" orientation="right" stroke="#0284c7" tick={{ fontSize: 11 }} label={{ value: 'Water (L)', angle: 90, position: 'insideRight', fontSize: 10, fill: '#0284c7' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line yAxisId="left" type="monotone" dataKey="avg_dmi_kg" name="DMI Intake (kg)" stroke="#166534" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line yAxisId="right" type="monotone" dataKey="avg_water_litres" name="Water (L)" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BCS Distribution Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Body Condition Score (BCS) Distribution</h3>
              <p className="text-xs text-slate-400">Herd population across 5-point dairy condition scale</p>
            </div>
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              Target: 3.00 - 3.50
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.bcs_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="count" name="Cow Count" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Two Columns: Recent Cows Preview & Recent Anomaly Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cows Overview Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isOwner ? "My Registered Cows" : "Registered Herd Registry"}
              </h3>
              <p className="text-xs text-slate-400">Quick view and health passport links</p>
            </div>
            <button
              onClick={() => navigate('/cows')}
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
            >
              View Full Registry <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {cows.slice(0, 5).map((cow) => (
              <div
                key={cow.id}
                onClick={() => navigate(`/cows/${cow.id}`)}
                className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <img src={cow.photo_url || "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=100"} alt={cow.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{cow.cowcare_id} — {cow.name || 'Unnamed'}</p>
                    <p className="text-[11px] text-slate-500">{cow.breed} • {cow.lactation_status} ({cow.daily_milk_production_litres} L/d)</p>
                  </div>
                </div>

                <div className="text-right flex items-center gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-700">BCS {cow.current_bcs}</span>
                    <p className="text-[10px] text-slate-400">{cow.current_weight_kg} kg</p>
                  </div>
                  <Eye className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Explainable Health Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Health Anomaly Alerts</h3>
              <p className="text-xs text-slate-400">Transparent rule-based & ML screenings</p>
            </div>
            <button
              onClick={() => navigate('/alerts')}
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
            >
              All Alerts <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No active health anomaly alerts currently flagged.
            </div>
          ) : (
            <div className="space-y-3">
              {recentAlerts.map((alt) => (
                <div key={alt.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{alt.cowcare_id} ({alt.cow_name})</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      alt.status === 'URGENT_VETERINARY_REVIEW' ? 'bg-rose-100 text-rose-800' :
                      alt.status === 'REVIEW_REQUIRED' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {alt.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium">{alt.rule_description}</p>
                  <p className="text-[11px] text-slate-400">
                    Baseline: {alt.baseline_value} | Observed: {alt.observed_value} ({alt.deviation_pct}%)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <EmergencyModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        preselectedCowId={selectedCowForSOS}
        onSubmitted={() => fetchDashboardData()}
      />
    </div>
  );
}
