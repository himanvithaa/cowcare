import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShieldAlert,
  Activity,
  HeartPulse,
  Utensils,
  Droplets,
  Video,
  AlertTriangle,
  Stethoscope,
  CalendarDays,
  FileSpreadsheet,
  LogOut,
  Building2,
  Users
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { user, role, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Cow Registry', path: '/cows', icon: Activity, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Nutrition Engine', path: '/nutrition', icon: Utensils, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Food Intake', path: '/food-intake', icon: Utensils, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Water Intake', path: '/water-intake', icon: Droplets, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Pen Vision / Zones', path: '/behaviour', icon: Video, roles: ['ADMIN', 'VETERINARIAN', 'MONITORING_STAFF'] },
    { name: 'Health Alerts', path: '/alerts', icon: AlertTriangle, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Emergency SOS', path: '/emergencies', icon: ShieldAlert, roles: ['ADMIN', 'VETERINARIAN', 'OWNER', 'MONITORING_STAFF'], highlight: true },
    { name: 'Veterinarians', path: '/vets', icon: Stethoscope, roles: ['ADMIN', 'OWNER', 'MONITORING_STAFF'] },
    { name: 'Appointments', path: '/appointments', icon: CalendarDays, roles: ['ADMIN', 'VETERINARIAN', 'OWNER'] },
    { name: 'Reports & Exports', path: '/reports', icon: FileSpreadsheet, roles: ['ADMIN', 'VETERINARIAN', 'MONITORING_STAFF'] },
  ];

  const allowedItems = navItems.filter(item => item.roles.includes(role));

  const roleBadgeColors = {
    ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
    VETERINARIAN: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    OWNER: 'bg-blue-100 text-blue-800 border-blue-200',
    MONITORING_STAFF: 'bg-amber-100 text-amber-800 border-amber-200'
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out
        lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white shadow-sm font-bold text-xl">
              🐄
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-lg tracking-tight leading-tight">CowCare AI</h1>
              <p className="text-xs text-slate-500 font-medium">Livestock Health & SOS</p>
            </div>
          </div>
        </div>

        {/* User profile card */}
        <div className="p-4 mx-3 my-3 bg-slate-50 rounded-xl border border-slate-100">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Logged In As</p>
          <p className="text-sm font-semibold text-slate-800 truncate mt-0.5">{user?.full_name}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${roleBadgeColors[role] || 'bg-slate-100 text-slate-700'}`}>
              {role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-2">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${item.highlight
                    ? isActive 
                      ? 'bg-rose-600 text-white font-semibold shadow-xs'
                      : 'text-rose-700 hover:bg-rose-50 border border-rose-200/60'
                    : isActive
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }
                `}
              >
                <Icon className={`w-4 h-4 ${item.highlight && 'text-rose-600'} shrink-0`} />
                <span className="truncate">{item.name}</span>
                {item.highlight && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom sign out */}
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
