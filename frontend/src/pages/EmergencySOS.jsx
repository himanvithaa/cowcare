import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  ShieldAlert, AlertOctagon, CheckCircle2, Clock,
  Phone, Mail, MapPin, User, Stethoscope, RefreshCw,
  Plus, X, AlertTriangle, FileText, ChevronRight,
  Send, History, ShieldCheck, ArrowUpRight
} from 'lucide-react';
import EmergencyModal from '../components/EmergencyModal';

export default function EmergencySOS() {
  const { user, isVet, isAdmin, isOwner } = useAuth();
  const [emergencies, setEmergencies] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [incidentDetail, setIncidentDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isSOSOpen, setIsSOSOpen] = useState(false);

  // Actions state
  const [ackNotes, setAckNotes] = useState('');
  const [isAckModalOpen, setIsAckModalOpen] = useState(false);
  const [resolveNotes, setResolveNotes] = useState('');
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const fetchEmergencies = async () => {
    setLoading(true);
    try {
      const res = await api.getEmergencies();
      setEmergencies(res.emergencies || []);
      if (res.emergencies?.length > 0 && !selectedIncident) {
        handleSelectIncident(res.emergencies[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIncident = async (id) => {
    setSelectedIncident(id);
    setDetailLoading(true);
    try {
      const data = await api.getEmergencyDetail(id);
      setIncidentDetail(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencies();
  }, []);

  const handleAcknowledge = async (e) => {
    e.preventDefault();
    try {
      await api.acknowledgeSOS(selectedIncident, { notes: ackNotes });
      setIsAckModalOpen(false);
      setAckNotes('');
      handleSelectIncident(selectedIncident);
      fetchEmergencies();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    try {
      await api.resolveSOS(selectedIncident, { resolution_notes: resolveNotes });
      setIsResolveModalOpen(false);
      setResolveNotes('');
      handleSelectIncident(selectedIncident);
      fetchEmergencies();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    try {
      await api.cancelSOS(selectedIncident, { reason: cancelReason });
      setIsCancelModalOpen(false);
      setCancelReason('');
      handleSelectIncident(selectedIncident);
      fetchEmergencies();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleTriggerEscalation = async () => {
    try {
      const res = await api.runEscalation();
      alert(res.message);
      fetchEmergencies();
      if (selectedIncident) handleSelectIncident(selectedIncident);
    } catch (err) {
      alert(err.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'CREATED':
      case 'NOTIFICATION_PENDING':
      case 'NOTIFIED':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'ACKNOWLEDGED':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'RESOLVED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'CANCELLED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-rose-600 animate-ping inline-block" />
            Emergency SOS Incident Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Rapid multi-channel dispatch, delivery telemetry, responder acknowledgement & escalation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={handleTriggerEscalation}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              title="Autonomous escalation scan"
            >
              Test Escalation Cycle
            </button>
          )}

          <button
            onClick={() => setIsSOSOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>TRIGGER EMERGENCY SOS</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incidents List (Left Column) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden lg:col-span-1">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recorded Incidents ({emergencies.length})</h3>
            <button onClick={fetchEmergencies} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[75vh] overflow-y-auto">
            {emergencies.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No emergency incidents on record.
              </div>
            ) : (
              emergencies.map((em) => (
                <div
                  key={em.id}
                  onClick={() => handleSelectIncident(em.id)}
                  className={`p-4 transition-colors cursor-pointer ${
                    selectedIncident === em.id ? 'bg-rose-50/70 border-l-4 border-rose-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">#{em.id} — {em.cowcare_id}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(em.status)}`}>
                      {em.status}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-rose-700 mt-1">
                    {em.emergency_type?.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-slate-600 truncate mt-0.5">{em.description}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                    <span>{em.location_facility} ({em.location_pen})</span>
                    <span>{new Date(em.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Incident Detail (Right 2 Columns) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 lg:col-span-2 space-y-6">
          {detailLoading ? (
            <div className="p-16 text-center text-xs text-slate-400">Loading incident detail...</div>
          ) : !incidentDetail?.emergency ? (
            <div className="p-16 text-center text-slate-400">Select an incident to view details.</div>
          ) : (
            <>
              {/* Incident Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">Incident #{incidentDetail.emergency.id}</span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusColor(incidentDetail.emergency.status)}`}>
                      {incidentDetail.emergency.status}
                    </span>
                    {incidentDetail.emergency.escalation_level > 0 && (
                      <span className="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                        Escalation Level {incidentDetail.emergency.escalation_level}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mt-1">
                    {incidentDetail.emergency.emergency_type?.replace('_', ' ')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Reported at {new Date(incidentDetail.emergency.timestamp).toLocaleString()} by {incidentDetail.emergency.triggered_by_name} ({incidentDetail.emergency.trigger_role})
                  </p>
                </div>

                {/* Status action buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  {incidentDetail.emergency.status !== 'ACKNOWLEDGED' && incidentDetail.emergency.status !== 'RESOLVED' && incidentDetail.emergency.status !== 'CANCELLED' && (
                    <button
                      onClick={() => setIsAckModalOpen(true)}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                    >
                      Acknowledge
                    </button>
                  )}

                  {incidentDetail.emergency.status !== 'RESOLVED' && incidentDetail.emergency.status !== 'CANCELLED' && (isVet || isAdmin) && (
                    <button
                      onClick={() => setIsResolveModalOpen(true)}
                      className="px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                    >
                      Resolve Incident
                    </button>
                  )}

                  {incidentDetail.emergency.status !== 'RESOLVED' && incidentDetail.emergency.status !== 'CANCELLED' && (
                    <button
                      onClick={() => setIsCancelModalOpen(true)}
                      className="px-3 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Cancel (Accidental)
                    </button>
                  )}
                </div>
              </div>

              {/* Description Card */}
              <div className="p-4 bg-rose-50/60 rounded-xl border border-rose-100 space-y-1">
                <p className="text-xs font-bold text-rose-900 uppercase tracking-wider">Reported Symptoms & Notes:</p>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">
                  {incidentDetail.emergency.description}
                </p>
              </div>

              {/* Metadata 3-Box */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" /> Location
                  </p>
                  <p className="font-bold text-slate-800 mt-1">{incidentDetail.emergency.location_facility}</p>
                  <p className="text-slate-500 text-[11px] font-semibold">{incidentDetail.emergency.location_pen}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-500" /> Owner Contact
                  </p>
                  <p className="font-bold text-slate-800 mt-1">{incidentDetail.emergency.owner_name}</p>
                  <p className="text-slate-500 text-[11px] font-mono">{incidentDetail.emergency.owner_phone}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5 text-slate-500" /> Assigned Vet
                  </p>
                  <p className="font-bold text-slate-800 mt-1">{incidentDetail.emergency.vet_name}</p>
                  <p className="text-slate-500 text-[11px] font-mono">{incidentDetail.emergency.vet_phone}</p>
                </div>
              </div>

              {/* Resolution / Cancellation Info if present */}
              {incidentDetail.emergency.resolution_notes && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-emerald-900">
                    Clinical Resolution Notes (by {incidentDetail.emergency.resolved_by_name || 'Veterinarian'}):
                  </p>
                  <p className="text-emerald-800 leading-relaxed">
                    {incidentDetail.emergency.resolution_notes}
                  </p>
                </div>
              )}

              {incidentDetail.emergency.cancellation_reason && (
                <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-slate-800">
                    Accidental SOS Cancellation Justification (by {incidentDetail.emergency.cancelled_by_name}):
                  </p>
                  <p className="text-slate-600">
                    {incidentDetail.emergency.cancellation_reason}
                  </p>
                </div>
              )}

              {/* Multi-Channel Notification Delivery Log */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-emerald-700" />
                    Multi-Channel Dispatch Telemetry Log
                  </h4>
                  <span className="text-[10px] text-slate-400">Verifiable transmission records</span>
                </div>

                <div className="space-y-2">
                  {(incidentDetail.notifications || []).map((notif) => (
                    <div key={notif.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{notif.recipient_name}</span>
                          <span className="text-[10px] text-slate-400">({notif.recipient_role})</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono text-[11px] text-slate-600">{notif.recipient_contact}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Channel: <strong>{notif.channel}</strong> {notif.error_message && `• Note: ${notif.error_message}`}
                        </p>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 self-start sm:self-auto ${
                        notif.status === 'DELIVERED' || notif.status === 'SENT' ? 'bg-emerald-100 text-emerald-800' :
                        notif.status === 'CONFIG_MISSING' ? 'bg-slate-200 text-slate-700' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {notif.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status History Audit Trail */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-600" />
                  Incident Progression History
                </h4>

                <div className="space-y-2">
                  {(incidentDetail.history || []).map((h) => (
                    <div key={h.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
                      <span className="font-mono text-[10px] text-slate-400 mt-0.5">
                        {new Date(h.changed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800">
                          {h.old_status ? `${h.old_status} ➔ ${h.new_status}` : `Created as ${h.new_status}`}
                        </p>
                        <p className="text-[11px] text-slate-500">{h.notes}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <EmergencyModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        onSubmitted={() => fetchEmergencies()}
      />

      {/* Acknowledge Modal */}
      {isAckModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Acknowledge Emergency Incident</h3>
            <form onSubmit={handleAcknowledge} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Acknowledgement Responder Notes</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Responder on route, triage underway..."
                  value={ackNotes}
                  onChange={(e) => setAckNotes(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsAckModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-amber-600 text-white rounded-lg text-xs font-bold cursor-pointer">Confirm Acknowledged</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {isResolveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Resolve Emergency Incident</h3>
            <p className="text-xs text-slate-500 mb-3">Record veterinary clinical care and outcome.</p>
            <form onSubmit={handleResolve} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Clinical Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Medical procedures performed, medications given, animal stabilized status..."
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsResolveModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Mark Resolved</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Cancel Accidental SOS</h3>
            <p className="text-xs text-slate-500 mb-3">Please specify the reason for cancellation for the audit record.</p>
            <form onSubmit={handleCancel} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cancellation Reason *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Button pressed accidentally by staff during tag inspection..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsCancelModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Back</button>
                <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer">Cancel SOS</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
