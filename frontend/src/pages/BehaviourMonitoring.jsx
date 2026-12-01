import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Video, UploadCloud, Play, CheckCircle2, AlertTriangle,
  Clock, Eye, Sparkles, Activity, Loader2, Download,
  Layers, MapPin, Info
} from 'lucide-react';

export default function BehaviourMonitoring() {
  const { user } = useAuth();
  const [cows, setCows] = useState([]);
  const [selectedCowId, setSelectedCowId] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState('');

  // Configurable Zones (Normalized 0.0 - 1.0)
  const [feedingZone, setFeedingZone] = useState({ x_min: 0.05, y_min: 0.15, x_max: 0.35, y_max: 0.85 });
  const [drinkingZone, setDrinkingZone] = useState({ x_min: 0.65, y_min: 0.15, x_max: 0.95, y_max: 0.85 });
  const [obsZone, setObsZone] = useState({ x_min: 0.36, y_min: 0.15, x_max: 0.64, y_max: 0.85 });

  useEffect(() => {
    api.getCows().then(res => {
      setCows(res.cows || []);
      if (res.cows?.length > 0) setSelectedCowId(res.cows[0].id);
    }).catch(() => {});
  }, []);

  const handleRunAnalysis = async (useSynthetic = false) => {
    setAnalyzing(true);
    setError('');
    setAnalysisResult(null);

    const formData = new FormData();
    if (selectedCowId) formData.append('cow_id', selectedCowId);
    if (videoFile && !useSynthetic) {
      formData.append('video', videoFile);
    }

    try {
      const res = await api.analyzeVideo(formData);
      setAnalysisResult(res.results);
    } catch (err) {
      setError(err.message || 'Video analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Computer Vision Pen & Zone Behaviour Monitor</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          OpenCV & Ultralytics YOLO cow detection, bounding tracking, and spatial zone occupancy.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls & Upload */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 lg:col-span-1">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Video className="w-5 h-5 text-emerald-800" />
            <h3 className="text-sm font-bold text-slate-900">Pen Camera Pipeline</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Pen / Cow</label>
            <select
              value={selectedCowId}
              onChange={(e) => setSelectedCowId(e.target.value)}
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white"
            >
              {cows.map(c => (
                <option key={c.id} value={c.id}>
                  {c.cowcare_id} - {c.name || 'Unnamed'} ({c.pen_number})
                </option>
              ))}
            </select>
          </div>

          {/* Upload Box */}
          <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-emerald-700 transition-colors">
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-1" />
            <p className="text-xs font-semibold text-slate-700">Upload Cattle MP4 Video</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Pen surveillance clip (H.264 / MP4)</p>
            <input
              type="file"
              accept="video/mp4,video/avi"
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              className="mt-2 text-xs w-full text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-800 hover:file:bg-emerald-100 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <button
              onClick={() => handleRunAnalysis(false)}
              disabled={analyzing}
              className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{analyzing ? 'Processing Frames...' : 'Run Vision Inference'}</span>
            </button>

            <button
              onClick={() => handleRunAnalysis(true)}
              disabled={analyzing}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>Generate & Analyze Synthetic Pen Video</span>
            </button>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
              {error}
            </div>
          )}

          {/* Configurable Zones Overview */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <p className="font-bold text-slate-800 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              <span>Configured Pen Zones:</span>
            </p>
            <div className="space-y-1 text-[11px] text-slate-600">
              <p className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700" />
                <strong>Feeding Zone:</strong> Left bunk boundary (x: 5% - 35%)
              </p>
              <p className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-700" />
                <strong>Drinking Zone:</strong> Right water trough (x: 65% - 95%)
              </p>
              <p className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" />
                <strong>Observation Zone:</strong> Center pen loafing (x: 36% - 64%)
              </p>
            </div>
          </div>
        </div>

        {/* Vision Analytics Output */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Computer Vision Analysis Results</h3>
              <p className="text-xs text-slate-400">Object detection, centroids, and zone residence durations</p>
            </div>
            {analysisResult && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                Model: {analysisResult.model_used}
              </span>
            )}
          </div>

          {analysisResult ? (
            <div className="space-y-5">
              {/* Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase">Feeding Zone</p>
                  <p className="text-2xl font-black text-emerald-950 mt-1">{analysisResult.feeding_zone_seconds}s</p>
                  <p className="text-[10px] text-emerald-700 mt-0.5">{analysisResult.feeding_visits} visits logged</p>
                </div>

                <div className="p-3.5 bg-sky-50 rounded-xl border border-sky-200">
                  <p className="text-[10px] font-bold text-sky-800 uppercase">Drinking Zone</p>
                  <p className="text-2xl font-black text-sky-950 mt-1">{analysisResult.drinking_zone_seconds}s</p>
                  <p className="text-[10px] text-sky-700 mt-0.5">{analysisResult.drinking_visits} visits logged</p>
                </div>

                <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200">
                  <p className="text-[10px] font-bold text-amber-800 uppercase">Observation Zone</p>
                  <p className="text-2xl font-black text-amber-950 mt-1">{analysisResult.observation_zone_seconds}s</p>
                  <p className="text-[10px] text-amber-700 mt-0.5">Loafing / Resting</p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-[10px] font-bold text-slate-700 uppercase">Activity Index</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{analysisResult.activity_index}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Motion displacement</p>
                </div>
              </div>

              {/* Pipeline Diagnostic Details */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Processing Details:</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-600">
                  <p>Processed Frames: <strong>{analysisResult.processed_frames}</strong></p>
                  <p>Clip Duration: <strong>{analysisResult.duration_seconds}s</strong></p>
                  <p>Confidence: <strong>{analysisResult.tracking_confidence_pct}%</strong></p>
                  <p>Detector: <strong>{analysisResult.model_used}</strong></p>
                </div>
              </div>

              {/* Scientific Caveats Required by Prompt */}
              <div className="p-4 bg-amber-50/80 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-amber-700" />
                  <span>Crucial Computer Vision Operational Caveats:</span>
                </p>
                <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
                  {(analysisResult.caveats || []).map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                  <li>Temporary tracking IDs do not guarantee individual cow identification if animals cross or occlude.</li>
                  <li>Zone occupancy records physical presence in proximity to stations, NOT validated nutritional ingestion.</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-20 text-slate-400 space-y-2">
              <Video className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold">No video analysis running.</p>
              <p className="text-xs">Upload a clip or click 'Generate & Analyze Synthetic Pen Video' to run YOLO detection.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
