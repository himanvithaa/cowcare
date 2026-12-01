import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Menu, ShieldAlert, Bell, UserCircle } from 'lucide-react';
import EmergencyModal from './EmergencyModal';

export default function Header({ onMenuClick }) {
  const { user, role } = useAuth();
  const [isSOSOpen, setIsSOSOpen] = useState(false);

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="p-2 -ml-2 text-slate-500 hover:text-slate-700 lg:hidden rounded-lg hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              CowCare AI System
            </h2>
            <p className="text-xs text-slate-400 hidden sm:block">Intelligent Livestock Health & Nutrition Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Prominent Emergency SOS Button */}
          <button
            onClick={() => setIsSOSOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-all hover:scale-[1.02] cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 animate-pulse" />
            <span>EMERGENCY SOS</span>
          </button>

          {/* User profile capsule */}
          <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-200 text-sm">
            <UserCircle className="w-7 h-7 text-emerald-800" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.full_name}</p>
              <p className="text-[10px] text-slate-500 capitalize">{role?.toLowerCase().replace('_', ' ')}</p>
            </div>
          </div>
        </div>
      </header>

      <EmergencyModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
      />
    </>
  );
}
