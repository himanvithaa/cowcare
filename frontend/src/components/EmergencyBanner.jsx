import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ShieldAlert, ArrowRight, BellRing } from 'lucide-react';

export default function EmergencyBanner() {
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function checkEmergencies() {
      try {
        const res = await api.getEmergencies();
        const active = (res.emergencies || []).filter(e => 
          ['CREATED', 'NOTIFICATION_PENDING', 'NOTIFIED', 'ACKNOWLEDGED'].includes(e.status)
        );
        setActiveEmergencies(active);
      } catch (err) {
        // silent fail on network glitch
      }
    }

    checkEmergencies();
    const interval = setInterval(checkEmergencies, 15000); // Check every 15s
    return () => clearInterval(interval);
  }, []);

  if (activeEmergencies.length === 0) return null;

  const latest = activeEmergencies[0];

  return (
    <div className="bg-rose-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between z-30 transition-all">
      <div className="flex items-center gap-3">
        <span className="p-1 rounded-full bg-rose-700 animate-ping">
          <BellRing className="w-4 h-4 text-white" />
        </span>
        <div className="text-xs sm:text-sm font-medium">
          <span className="font-bold tracking-wide uppercase mr-2">[ACTIVE SOS INCIDENT]</span>
          <span>CowCare ID: <strong>{latest.cowcare_id}</strong> — {latest.emergency_type.replace('_', ' ')} at {latest.location_facility} ({latest.location_pen})</span>
          {activeEmergencies.length > 1 && (
            <span className="ml-2 bg-rose-800 px-2 py-0.5 rounded-full text-xs font-semibold">
              +{activeEmergencies.length - 1} more active
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => navigate('/emergencies')}
        className="flex items-center gap-1.5 bg-white text-rose-700 px-3 py-1 rounded-md text-xs sm:text-sm font-semibold hover:bg-rose-50 transition-colors shadow-xs ml-4 whitespace-nowrap cursor-pointer"
      >
        <span>Respond Now</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
