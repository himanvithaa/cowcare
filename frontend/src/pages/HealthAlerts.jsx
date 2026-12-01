import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  AlertTriangle, ShieldAlert, CheckCircle2, Clock,
  Sparkles, Filter, RefreshCw, Eye, Stethoscope, X,
  FileCheck2, ChevronRight, AlertOctagon
} from 'lucide-react';

export default function HealthAlerts() {
  const { user, isVet, isAdmin } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewFilter, setReviewFilter] = useState('');
  const [screening, setScreening] = useState(false);
  const [screenMsg, setScreenMsg] = useState('');

  // Review Modal State
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [vetNotes, setVetNotes] = useState('');
  const [reviewAction, setReviewAction] = useState('RESOLVED');
  const [reviewLoading, setReviewLoading] = useState(false);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      let query = '';
      if (statusFilter) query += `status=${statusFilter}&`;
      if (reviewFilter) query += `review_status=${reviewFilter}&`;
      const res = await api.getAnomalies(query);
      setAlerts(res.alerts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter, reviewFilter]);

  const handleRunScreening = async () => {
    setScreening(true);
    setScreenMsg('');
    try {
      const res = await api.runScreening();
      setScreenMsg(res.message);
      fetchAlerts();
    } catch (err) {
      alert(err.message);
    } finally {
      setScreening(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAlert) return;
    setReviewLoading(true);
    try {
      await api.reviewAnomaly(selectedAlert.id, {
        review_status: reviewAction,
        vet_notes: vetNotes
      });
      setSelectedAlert(null);
      fetchAlerts();
    } catch (err) {
      alert(err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  const getPriorityBadge = (status) => {
    switch (status) {
      case 'URGENT_VETERINARY_REVIEW':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'REVIEW_REQUIRED':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'MONITOR':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Health Anomaly Screening Engine</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Transparent rule-based priority flags & Scikit-Learn multivariate outlier detection.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isAdmin || isVet) && (
            <button
              onClick={handleRunScreening}
              disabled={screening}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>{screening ? 'Screening Herd...' : 'Run Herd Screening'}</span>
            </button>
          )}
        </div>
      </div>

      {screenMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center justify-between">
          <span>{screenMsg}</span>
          <button onClick={() => setScreenMsg('')} className="text-emerald-700 font-bold">×</button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs">
          <label className="font-semibold text-slate-700">Operational Priority:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:bg-white"
          >
            <option value="">All Priorities</option>
            <option value="URGENT_VETERINARY_REVIEW">URGENT VETERINARY REVIEW</option>
            <option value="REVIEW_REQUIRED">REVIEW REQUIRED</option>
            <option value="MONITOR">MONITOR</option>
            <option value="NORMAL">NORMAL</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="font-semibold text-slate-700">Review Status:</label>
          <select
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:bg-white"
          >
            <option value="">All Review States</option>
            <option value="OPEN">OPEN</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="DISMISSED">DISMISSED</option>
          </select>
        </div>

        <button
          onClick={fetchAlerts}
          className="ml-auto p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading screening alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-2xl border border-slate-200/80 text-slate-400 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No active anomaly alerts.</p>
            <p className="text-xs">All monitored metrics currently conform to individual biological baselines.</p>
          </div>
        ) : (
          alerts.map((alt) => (
            <div
              key={alt.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl border ${getPriorityBadge(alt.status)} shrink-0`}>
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{alt.cowcare_id}</span>
                      <span className="text-xs text-slate-500 font-medium">({alt.cow_name || 'Cow'})</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs text-slate-500">Owner: {alt.owner_name}</span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-800 mt-0.5">{alt.triggering_metric}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getPriorityBadge(alt.status)}`}>
                    {alt.status?.replace('_', ' ')}
                  </span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                    alt.review_status === 'OPEN' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {alt.review_status}
                  </span>
                </div>
              </div>

              {/* Trigger Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold">Rule Triggered</span>
                  <p className="font-mono font-bold text-slate-800">{alt.rule_triggered}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold">Baseline vs Observed</span>
                  <p className="font-bold text-slate-900">
                    Baseline: {alt.baseline_value ?? 'N/A'} | Observed: <strong className="text-rose-600">{alt.observed_value}</strong>
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold">Magnitude of Deviation</span>
                  <p className="font-bold text-rose-600">{alt.deviation_pct}%</p>
                </div>
              </div>

              {/* Rule Description & Recommended Action */}
              <div className="space-y-1.5 text-xs">
                <p className="text-slate-700">
                  <strong>Trigger Description:</strong> {alt.rule_description}
                </p>
                <p className="text-emerald-900 font-medium bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-200/60">
                  <strong>Recommended Next Clinical Action:</strong> {alt.recommended_action}
                </p>
                {alt.data_quality_info && (
                  <p className="text-[11px] text-slate-400">
                    Data Quality Context: {alt.data_quality_info}
                  </p>
                )}
                {alt.vet_notes && (
                  <p className="text-xs bg-slate-100 p-2 rounded-lg text-slate-700">
                    <strong>Veterinarian Resolution Notes:</strong> {alt.vet_notes} (by {alt.reviewed_by_name || 'Dr. Jenkins'})
                  </p>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400">
                <span>Observed at: {new Date(alt.observation_timestamp).toLocaleString()}</span>
                {(isVet || isAdmin) && alt.review_status === 'OPEN' && (
                  <button
                    onClick={() => { setSelectedAlert(alt); setVetNotes(''); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg font-bold cursor-pointer transition-colors"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Review & Resolve Alert</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Review & Resolve Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Veterinary Clinical Review: {selectedAlert.cowcare_id}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Rule: {selectedAlert.rule_triggered} ({selectedAlert.triggering_metric})
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Review Outcome Action *</label>
                <select
                  value={reviewAction}
                  onChange={(e) => setReviewAction(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                >
                  <option value="RESOLVED">RESOLVED (Action taken / exam completed)</option>
                  <option value="ACKNOWLEDGED">ACKNOWLEDGED (Under ongoing monitoring)</option>
                  <option value="DISMISSED">DISMISSED (False reading / benign explanation)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Veterinarian Examination Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Clinical assessment, observations, reason for resolution or monitoring instructions..."
                  value={vetNotes}
                  onChange={(e) => setVetNotes(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAlert(null)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  {reviewLoading ? 'Saving...' : 'Save Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
