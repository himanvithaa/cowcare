import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Utensils, Sparkles, Plus, AlertCircle, RefreshCw,
  Clock, CheckCircle, ShieldAlert, BarChart3, Loader2,
  Info
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

export default function FoodIntakeMonitoring() {
  const { user, isStaff, isAdmin } = useAuth();
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState('');
  const [feedData, setFeedData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Manual Entry Form State
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    station_id: 'BUNK-01',
    weight_before_kg: 12.5,
    weight_after_kg: 7.2,
    duration_seconds: 480,
    feed_moisture_pct: 12.0
  });

  // Simulator State
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState('');

  const loadCowsAndData = async () => {
    setLoading(true);
    try {
      const res = await api.getCows();
      setCows(res.cows || []);
      if (res.cows?.length > 0) {
        const initialId = selectedCowId || res.cows[0].id;
        setSelectedCowId(initialId);
        const data = await api.getFeedIntake(initialId);
        setFeedData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCowsAndData();
  }, []);

  const handleCowChange = async (cowId) => {
    setSelectedCowId(cowId);
    setLoading(true);
    try {
      const data = await api.getFeedIntake(cowId);
      setFeedData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.recordManualFeed({
        cow_id: parseInt(selectedCowId),
        ...manualForm
      });
      setIsManualOpen(false);
      handleCowChange(selectedCowId);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRunSimulator = async () => {
    setSimulating(true);
    setSimResult('');
    try {
      const res = await api.simulateSensors({ cow_id: parseInt(selectedCowId), days: 5 });
      setSimResult(`Generated ${res.feed_events_created} RFID feeding events (Source: SIMULATED).`);
      handleCowChange(selectedCowId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Individual Food Intake Monitoring</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            RFID smart feeder telemetry, apparent feed disappearance, and dry matter conversion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isAdmin || isStaff) && (
            <>
              <button
                onClick={handleRunSimulator}
                disabled={simulating}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>{simulating ? 'Generating...' : 'Simulate Sensor Events'}</span>
              </button>

              <button
                onClick={() => setIsManualOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Manual Entry</span>
              </button>
            </>
          )}
        </div>
      </div>

      {simResult && (
        <div className="p-3 bg-purple-50 border border-purple-200 text-purple-900 text-xs rounded-xl font-medium flex items-center justify-between">
          <span>{simResult}</span>
          <button onClick={() => setSimResult('')} className="text-purple-600 font-bold">×</button>
        </div>
      )}

      {/* Cow Selector & Target Overview */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label className="text-xs font-bold text-slate-700 whitespace-nowrap">Select Cow:</label>
          <select
            value={selectedCowId}
            onChange={(e) => handleCowChange(e.target.value)}
            className="text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50 focus:bg-white"
          >
            {cows.map(c => (
              <option key={c.id} value={c.id}>{c.cowcare_id} - {c.name || 'Unnamed'} ({c.breed})</option>
            ))}
          </select>
        </div>

        {feedData && (
          <div className="flex items-center gap-4 text-xs">
            <div className="text-right sm:text-left">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Biological DMI Target:</span>
              <p className="font-bold text-emerald-900">{feedData.reference_target_dmi_kg} kg/day</p>
            </div>
            <div className="pl-4 border-l border-slate-200 text-right sm:text-left">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Latest Events:</span>
              <p className="font-bold text-slate-800">{feedData.recent_events?.length || 0} logged</p>
            </div>
          </div>
        )}
      </div>

      {/* Daily Aggregates Chart */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Daily Apparent Feed Disappearance & DMI</h3>
            <p className="text-xs text-slate-400">Aggregated daily events (kg As-Fed and kg Dry Matter)</p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
            Daily Summaries
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={feedData?.daily_aggregates || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} label={{ value: 'Kilograms (kg)', angle: -90, position: 'insideLeft', fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="total_feed_disappearance_kg" name="As-Fed Disappearance (kg)" fill="#166534" radius={[4, 4, 0, 0]} />
              <Bar dataKey="total_dmi_kg" name="Estimated DMI Consumed (kg)" fill="#0d9488" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Telemetry Events Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Individual Feeding Bunk Events Log</h3>
            <p className="text-xs text-slate-400">Raw weight sensor telemetry with validation flags</p>
          </div>
          <span className="text-xs text-slate-500">Showing last 50 events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Station / Sensor</th>
                <th className="py-2.5 px-4">Weight Before</th>
                <th className="py-2.5 px-4">Weight After</th>
                <th className="py-2.5 px-4">Disappearance</th>
                <th className="py-2.5 px-4">Est. DMI</th>
                <th className="py-2.5 px-4">Duration</th>
                <th className="py-2.5 px-4">Data Source</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(feedData?.recent_events || []).map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                    {new Date(ev.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-slate-800">{ev.station_id}</p>
                    <p className="text-[10px] text-slate-400">{ev.sensor_id}</p>
                  </td>
                  <td className="py-2.5 px-4">{ev.weight_before_kg} kg</td>
                  <td className="py-2.5 px-4">{ev.weight_after_kg} kg</td>
                  <td className="py-2.5 px-4 font-bold text-emerald-900">
                    {ev.feed_disappearance_kg} kg
                  </td>
                  <td className="py-2.5 px-4 font-bold text-teal-800">
                    {ev.estimated_dmi_consumed_kg} kg
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {Math.round(ev.duration_seconds / 60)} mins
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      ev.data_source === 'REAL_SENSOR' ? 'bg-emerald-100 text-emerald-800' :
                      ev.data_source === 'MANUAL_ENTRY' ? 'bg-blue-100 text-blue-800' :
                      'bg-purple-100 text-purple-800 border border-purple-200'
                    }`}>
                      {ev.data_source}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                      ev.validation_flag === 'VALID' ? 'text-emerald-700 bg-emerald-50' :
                      'text-rose-700 bg-rose-50 font-bold'
                    }`}>
                      {ev.validation_flag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Entry Modal */}
      {isManualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Record Manual Feeding Observation</h3>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Feeding Station ID *</label>
                <input
                  type="text"
                  required
                  value={manualForm.station_id}
                  onChange={(e) => setManualForm({ ...manualForm, station_id: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight Before (kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={manualForm.weight_before_kg}
                    onChange={(e) => setManualForm({ ...manualForm, weight_before_kg: parseFloat(e.target.value) })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight After (kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={manualForm.weight_after_kg}
                    onChange={(e) => setManualForm({ ...manualForm, weight_after_kg: parseFloat(e.target.value) })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (seconds) *</label>
                  <input
                    type="number"
                    required
                    value={manualForm.duration_seconds}
                    onChange={(e) => setManualForm({ ...manualForm, duration_seconds: parseInt(e.target.value) })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Feed Moisture (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={manualForm.feed_moisture_pct}
                    onChange={(e) => setManualForm({ ...manualForm, feed_moisture_pct: parseFloat(e.target.value) })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsManualOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Submit Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
