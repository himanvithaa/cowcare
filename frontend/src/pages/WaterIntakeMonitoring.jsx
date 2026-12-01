import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Droplets, Sparkles, Plus, AlertCircle, RefreshCw,
  Clock, CheckCircle, ShieldAlert, BarChart3, Loader2,
  Info
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

export default function WaterIntakeMonitoring() {
  const { user, isStaff, isAdmin } = useAuth();
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState('');
  const [waterData, setWaterData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Manual Entry Form State
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    station_id: 'TROUGH-01',
    volume_litres: 18.5,
    duration_seconds: 75
  });

  const loadCowsAndData = async () => {
    setLoading(true);
    try {
      const res = await api.getCows();
      setCows(res.cows || []);
      if (res.cows?.length > 0) {
        const initialId = selectedCowId || res.cows[0].id;
        setSelectedCowId(initialId);
        const data = await api.getWaterIntake(initialId);
        setWaterData(data);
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
      const data = await api.getWaterIntake(cowId);
      setWaterData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.recordManualWater({
        cow_id: parseInt(selectedCowId),
        ...manualForm
      });
      setIsManualOpen(false);
      handleCowChange(selectedCowId);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Individual Water Intake Monitoring</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            RFID individual drinking stations, water meter flow sensors, and biological hydration comparisons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isAdmin || isStaff) && (
            <button
              onClick={() => setIsManualOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Record Water Intake</span>
            </button>
          )}
        </div>
      </div>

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

        {waterData && (
          <div className="flex items-center gap-4 text-xs">
            <div className="text-right sm:text-left">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Estimated Biological Requirement:</span>
              <p className="font-bold text-sky-900">{waterData.reference_target_water_litres} Litres/day</p>
            </div>
            <div className="pl-4 border-l border-slate-200 text-right sm:text-left">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Recorded Events:</span>
              <p className="font-bold text-slate-800">{waterData.recent_events?.length || 0} logged</p>
            </div>
          </div>
        )}
      </div>

      {/* Daily Aggregated Water Chart */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Daily Water Consumption vs Calculated Target</h3>
            <p className="text-xs text-slate-400">Total individual liters recorded per 24h cycle</p>
          </div>
          <span className="text-[11px] font-semibold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
            Smart Flow Meters
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={waterData?.daily_aggregates || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} label={{ value: 'Litres (L)', angle: -90, position: 'insideLeft', fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="total_litres" name="Recorded Water Intake (L)" fill="#0284c7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Water Telemetry Events Log */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Individual Water Station Readings</h3>
            <p className="text-xs text-slate-400">Flow meter events and sensor reliability metrics</p>
          </div>
          <span className="text-xs text-slate-500">Showing last 50 events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Station / Sensor</th>
                <th className="py-2.5 px-4">Volume (Litres)</th>
                <th className="py-2.5 px-4">Duration</th>
                <th className="py-2.5 px-4">Confidence</th>
                <th className="py-2.5 px-4">Data Source</th>
                <th className="py-2.5 px-4">Sensor Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(waterData?.recent_events || []).map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                    {new Date(ev.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-slate-800">{ev.station_id}</p>
                    <p className="text-[10px] text-slate-400">{ev.sensor_id}</p>
                  </td>
                  <td className="py-2.5 px-4 font-bold text-sky-900 text-sm">
                    {ev.volume_litres} L
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {ev.duration_seconds}s
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ev.measurement_confidence === 'HIGH' ? 'bg-emerald-100 text-emerald-800' :
                      ev.measurement_confidence === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {ev.measurement_confidence}
                    </span>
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
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                      {ev.sensor_status}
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
            <h3 className="text-lg font-bold text-slate-900 mb-2">Record Manual Water Intake Observation</h3>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Drinking Trough ID *</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Volume in Litres *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={manualForm.volume_litres}
                    onChange={(e) => setManualForm({ ...manualForm, volume_litres: parseFloat(e.target.value) })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (seconds)</label>
                  <input
                    type="number"
                    value={manualForm.duration_seconds}
                    onChange={(e) => setManualForm({ ...manualForm, duration_seconds: parseInt(e.target.value) })}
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
