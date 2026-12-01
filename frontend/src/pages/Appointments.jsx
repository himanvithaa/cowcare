import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  CalendarDays, Plus, Clock, CheckCircle2,
  XCircle, Stethoscope, User, AlertCircle
} from 'lucide-react';

export default function Appointments() {
  const { user, isVet, isOwner, isAdmin } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [cows, setCows] = useState([]);
  const [vets, setVets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [form, setForm] = useState({
    cow_id: '',
    vet_id: '',
    appointment_date: '',
    reason: ''
  });

  const fetchAppts = async () => {
    setLoading(true);
    try {
      const [aRes, cRes, vRes] = await Promise.all([
        api.getAppointments(),
        api.getCows(),
        api.getVets()
      ]);
      setAppointments(aRes.appointments || []);
      setCows(cRes.cows || []);
      setVets(vRes.vets || []);
      if (cRes.cows?.length > 0) setForm(prev => ({ ...prev, cow_id: cRes.cows[0].id }));
      if (vRes.vets?.length > 0) setForm(prev => ({ ...prev, vet_id: vRes.vets[0].id }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.requestAppointment({
        ...form,
        appointment_date: form.appointment_date.replace('T', ' ') + ':00'
      });
      setIsModalOpen(false);
      fetchAppts();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.updateAppointment(id, { status });
      fetchAppts();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Veterinary Appointments</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Routine herd examinations, pregnancy palpations, and follow-up medical visits.
          </p>
        </div>

        {isOwner && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Request Appointment</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading appointments schedule...</div>
        ) : appointments.length === 0 ? (
          <div className="p-16 text-center text-slate-400 space-y-2">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No scheduled appointments.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map((a) => (
              <div key={a.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{a.cowcare_id} ({a.cow_name})</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      a.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' :
                      a.status === 'COMPLETED' ? 'bg-blue-100 text-blue-800' :
                      a.status === 'CANCELLED' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {a.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{a.reason}</p>
                  <p className="text-[11px] text-slate-400">
                    Vet: <strong>{a.vet_name || 'Dr. Jenkins'}</strong> | Requested By: {a.requested_by_name} | Date: {new Date(a.appointment_date).toLocaleString()}
                  </p>
                </div>

                {isVet && a.status === 'REQUESTED' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleStatusUpdate(a.id, 'CONFIRMED')}
                      className="px-3 py-1.5 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(a.id, 'CANCELLED')}
                      className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                )}
                {isVet && a.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handleStatusUpdate(a.id, 'COMPLETED')}
                    className="px-3 py-1.5 bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Mark Exam Completed
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Appointment Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Request Veterinary Appointment</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Cow *</label>
                <select
                  required
                  value={form.cow_id}
                  onChange={(e) => setForm({ ...form, cow_id: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                >
                  {cows.map(c => (
                    <option key={c.id} value={c.id}>{c.cowcare_id} - {c.name || 'Unnamed'}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Veterinarian *</label>
                <select
                  required
                  value={form.vet_id}
                  onChange={(e) => setForm({ ...form, vet_id: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                >
                  {vets.map(v => (
                    <option key={v.id} value={v.id}>{v.full_name} ({v.clinic_name})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Appointment Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.appointment_date}
                  onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Visit *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Clinical observation, pre-breeding exam, routine health assessment..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
