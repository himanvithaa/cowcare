import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Stethoscope, User, HardHat, Lock, ArrowRight, Loader2 } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e?.preventDefault();
    if (!username || !password) {
      setError('Please enter username and password.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (user, pass) => {
    setUsername(user);
    setPassword(pass);
    setLoading(true);
    setError('');
    try {
      await login(user, pass);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed quick login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-emerald-800 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto shadow-md mb-3 font-bold">
            🐄
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">CowCare AI</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Intelligent Livestock Health, Nutrition & Emergency Monitoring
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-1">Sign in to your account</h2>
          <p className="text-xs text-slate-500 mb-6">Select your portal role or enter credentials below.</p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username or Email
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin or dr.sarah"
                className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-700 bg-slate-50 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-700 bg-slate-50 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-sm font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer mt-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Switcher */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">
              Quick Role Demo Access (1-Click)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickLogin('admin', 'Admin@123')}
                className="flex items-center gap-2 p-2.5 text-left rounded-lg border border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 transition-colors cursor-pointer text-xs font-semibold text-purple-900"
              >
                <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
                <div className="truncate">
                  <p className="truncate">Admin</p>
                  <p className="text-[10px] text-purple-600 font-normal">Marcus Vance</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickLogin('dr.sarah', 'Vet@123')}
                className="flex items-center gap-2 p-2.5 text-left rounded-lg border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 transition-colors cursor-pointer text-xs font-semibold text-emerald-900"
              >
                <Stethoscope className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="truncate">
                  <p className="truncate">Veterinarian</p>
                  <p className="text-[10px] text-emerald-600 font-normal">Dr. Sarah Jenkins</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickLogin('john_farmer', 'Owner@123')}
                className="flex items-center gap-2 p-2.5 text-left rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 transition-colors cursor-pointer text-xs font-semibold text-blue-900"
              >
                <User className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="truncate">
                  <p className="truncate">Cow Owner</p>
                  <p className="text-[10px] text-blue-600 font-normal">John Miller</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickLogin('mike_staff', 'Staff@123')}
                className="flex items-center gap-2 p-2.5 text-left rounded-lg border border-amber-200 bg-amber-50/50 hover:bg-amber-100/70 transition-colors cursor-pointer text-xs font-semibold text-amber-900"
              >
                <HardHat className="w-4 h-4 text-amber-600 shrink-0" />
                <div className="truncate">
                  <p className="truncate">Staff</p>
                  <p className="text-[10px] text-amber-600 font-normal">Mike Larson</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          CowCare AI Platform &copy; 2026. Certified Evidence-Based Livestock Monitoring.
        </p>
      </div>
    </div>
  );
}
