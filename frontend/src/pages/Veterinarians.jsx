import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Stethoscope, Phone, Mail, Building, Award, CheckCircle } from 'lucide-react';

export default function Veterinarians() {
  const [vets, setVets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getVets().then(res => {
      setVets(res.vets || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Assigned Veterinarians Roster</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Licensed bovine specialists, emergency response on-call contacts, and clinic affiliations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vets.map((v) => (
          <div key={v.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">{v.full_name}</h3>
                <p className="text-xs font-semibold text-emerald-800">{v.specialization}</p>
                <p className="text-[10px] text-slate-400 font-mono">Lic: {v.license_number}</p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <p className="flex items-center gap-2">
                <Building className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{v.clinic_name || 'Livestock Health Center'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-rose-500 shrink-0" />
                <span className="font-bold text-rose-700">Emergency: {v.emergency_phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{v.email}</span>
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Assigned Cows: <strong>{v.assigned_cow_count}</strong></span>
              <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>On-Call Active</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
