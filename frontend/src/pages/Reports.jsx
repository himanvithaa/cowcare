import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  FileSpreadsheet, Download, Printer, FileText,
  Activity, ShieldAlert, Utensils, Droplets, CheckCircle2
} from 'lucide-react';

export default function Reports() {
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api.getCows().then(res => {
      setCows(res.cows || []);
      if (res.cows?.length > 0) setSelectedCowId(res.cows[0].id);
    }).catch(() => {});
  }, []);

  const handleDownloadCowCSV = async () => {
    if (!selectedCowId) return;
    setDownloading(true);
    try {
      const blob = await api.exportCowCSV(selectedCowId);
      const cow = cows.find(c => c.id === parseInt(selectedCowId));
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cow_${cow?.cowcare_id || 'health'}_report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadEmergenciesCSV = async () => {
    try {
      const blob = await api.exportEmergenciesCSV();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cowcare_emergencies_incident_log.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports & Analytical Exports</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Audit-ready CSV telemetry exports and printable digital health passports.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cow Health Passport Report Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Individual Cow Health Passport Report</h3>
              <p className="text-xs text-slate-400">Includes BCS, weight history, feeding & water intake logs</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Animal:</label>
            <select
              value={selectedCowId}
              onChange={(e) => setSelectedCowId(e.target.value)}
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
            >
              {cows.map(c => (
                <option key={c.id} value={c.id}>{c.cowcare_id} - {c.name || 'Unnamed'} ({c.breed})</option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              onClick={handleDownloadCowCSV}
              disabled={downloading}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Exporting...' : 'Export CSV Dataset'}</span>
            </button>

            <button
              onClick={() => window.open(`/cows/${selectedCowId}`, '_blank')}
              className="flex items-center gap-1.5 py-2 px-4 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Printable View</span>
            </button>
          </div>
        </div>

        {/* Emergencies Incident Audit Log */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Emergency SOS Incident Audit Log</h3>
              <p className="text-xs text-slate-400">Complete incident timelines, responder logs, and resolution notes</p>
            </div>
          </div>

          <p className="text-xs text-slate-600">
            Export all recorded critical incidents, location pens, trigger timestamps, acknowledgment durations, and resolution clinical comments.
          </p>

          <div className="pt-8">
            <button
              onClick={handleDownloadEmergenciesCSV}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Complete Incident Audit Log (CSV)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
