import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import EmergencyBanner from './components/EmergencyBanner';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CowRegistry from './pages/CowRegistry';
import CowPassport from './pages/CowPassport';
import NutritionEngine from './pages/NutritionEngine';
import FoodIntakeMonitoring from './pages/FoodIntakeMonitoring';
import WaterIntakeMonitoring from './pages/WaterIntakeMonitoring';
import BehaviourMonitoring from './pages/BehaviourMonitoring';
import HealthAlerts from './pages/HealthAlerts';
import EmergencySOS from './pages/EmergencySOS';
import Veterinarians from './pages/Veterinarians';
import Appointments from './pages/Appointments';
import Reports from './pages/Reports';

function ProtectedLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Global Real-Time Emergency Banner */}
      <EmergencyBanner />

      <div className="flex flex-1">
        {/* Navigation Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
          <Header onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/cows" element={<CowRegistry />} />
              <Route path="/cows/:id" element={<CowPassport />} />
              <Route path="/nutrition" element={<NutritionEngine />} />
              <Route path="/food-intake" element={<FoodIntakeMonitoring />} />
              <Route path="/water-intake" element={<WaterIntakeMonitoring />} />
              <Route path="/behaviour" element={<BehaviourMonitoring />} />
              <Route path="/alerts" element={<HealthAlerts />} />
              <Route path="/emergencies" element={<EmergencySOS />} />
              <Route path="/emergencies/:id" element={<EmergencySOS />} />
              <Route path="/vets" element={<Veterinarians />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
