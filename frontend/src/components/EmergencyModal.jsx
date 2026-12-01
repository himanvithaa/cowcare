import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { ShieldAlert, AlertOctagon, X, CheckCircle, Loader2 } from 'lucide-react';

export default function EmergencyModal({ isOpen, onClose, preselectedCowId = null, onSubmitted }) {
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState(preselectedCowId || '');
  const [emergencyType, setEmergencyType] = useState('RESPIRATORY_DISTRESS');
  const [description, setDescription] = useState('');
  const [locationFacility, setLocationFacility] = useState('');
  const [locationPen, setLocationPen] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setSuccessResult(null);
      if (preselectedCowId) setSelectedCowId(preselectedCowId);

      api.getCows().then(res => {
        setCows(res.cows || []);
        if (!selectedCowId && res.cows?.length > 0 && !preselectedCowId) {
          setSelectedCowId(res.cows[0].id);
        }
      }).catch(() => {});
    }
  }, [isOpen, preselectedCowId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCowId) {
      setError('Please select a cow.');
      return;
    }
    if (!description.trim()) {
      setError('Please describe the observed emergency situation.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.triggerSOS({
        cow_id: parseInt(selectedCowId),
        emergency_type: emergencyType,
        description: description.trim(),
        location_facility: locationFacility || undefined,
        location_pen: locationPen || undefined
      });

      setSuccessResult(res.emergency);
      if (onSubmitted) onSubmitted(res.emergency);
    } catch (err) {
      setError(err.message || 'Failed to dispatch SOS alert.');
    } finally {
      setLoading(false);
    }
  };

  const emergencyTypes = [
    { value: 'RESPIRATORY_DISTRESS', label: 'Acute Respiratory Distress / Panting' },
    { value: 'ACUTE_BLOAT', label: 'Acute Ruminal Bloat / Tympany' },
    { value: 'DYSTOCIA_CALVING', label: 'Dystocia (Difficult / Obstructed Calving)' },
    { value: 'SEVERE_TRAUMA', label: 'Severe Trauma / Fracture / Hemorrhage' },
    { value: 'SUDDEN_PROSTRATION', label: 'Sudden Prostration / Downer Cow' },
    { value: 'SEVERE_MASTITIS', label: 'Acute Toxic Mastitis' },
    { value: 'OTHER', label: 'Other Critical Medical Emergency' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-rose-100 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {!successResult ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3 border-b border-rose-100 pb-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
                <AlertOctagon className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 leading-tight">Emergency SOS Dispatch</h3>
                <p className="text-xs text-rose-600 font-medium">Instantly alerts Assigned Veterinarian, Owner & Admins</p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
                {error}
              </div>
            )}

            {/* Select Cow */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Cow *
              </label>
              <select
                value={selectedCowId}
                onChange={(e) => setSelectedCowId(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="">-- Choose Cow --</option>
                {cows.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.cowcare_id} - {c.name || 'Unnamed'} ({c.breed}, Pen: {c.pen_number})
                  </option>
                ))}
              </select>
            </div>

            {/* Emergency Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Emergency Condition Category *
              </label>
              <select
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
              >
                {emergencyTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Location overrides if needed */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Facility Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. North Barn"
                  value={locationFacility}
                  onChange={(e) => setLocationFacility(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pen / Stall #
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pen 1B"
                  value={locationPen}
                  onChange={(e) => setLocationPen(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            {/* Emergency Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Describe Immediate Symptoms & Severity *
              </label>
              <textarea
                rows={3}
                placeholder="Observed signs, behavior, posture, breathing rate, consciousness..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs text-slate-500 space-y-1">
              <p className="font-semibold text-slate-700">Multi-Channel Protocol:</p>
              <p>• In-App notification delivered immediately to Assigned Vet & Admins.</p>
              <p>• Email dispatch triggered to registered emergency contacts.</p>
              <p>• Escalation cycle alerts backup contacts if unacknowledged within 15 mins.</p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2 bg-rose-600 text-white rounded-lg text-sm font-bold hover:bg-rose-700 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Dispatching...</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4" />
                    <span>TRIGGER EMERGENCY SOS</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">SOS Incident Dispatched</h3>
              <p className="text-sm text-slate-600 mt-1">
                Incident record created for <strong>{successResult.cowcare_id}</strong>. Responders have been notified.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600 text-left border border-slate-200 space-y-1">
              <p><strong>Incident ID:</strong> #{successResult.id}</p>
              <p><strong>Status:</strong> {successResult.status}</p>
              <p><strong>Assigned Vet:</strong> {successResult.vet_name} ({successResult.vet_phone})</p>
              <p><strong>Location:</strong> {successResult.location_facility} - {successResult.location_pen}</p>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Close Confirmation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
