import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  Plus, Search, Filter, ShieldAlert, Activity,
  Eye, RefreshCw, X, Loader2, Sparkles, Building2
} from 'lucide-react';
import EmergencyModal from '../components/EmergencyModal';

export default function CowRegistry() {
  const { user, role, isAdmin, isStaff } = useAuth();
  const navigate = useNavigate();

  const [cows, setCows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [selectedCowForSOS, setSelectedCowForSOS] = useState(null);

  // Registration Form State
  const [formData, setFormData] = useState({
    cowcare_id: '',
    rfid_tag: '',
    ear_tag: '',
    name: '',
    breed: 'Holstein Friesian',
    date_of_birth: '2023-01-15',
    estimated_age_months: 36,
    sex: 'FEMALE',
    owner_id: '',
    assigned_vet_id: '',
    facility_id: '',
    pen_id: '',
    current_weight_kg: 550,
    current_bcs: 3.0,
    pregnancy_status: 'NOT_PREGNANT',
    days_pregnant: 0,
    lactation_status: 'LACTATING',
    lactation_stage: 'MID',
    daily_milk_production_litres: 25.0,
    existing_conditions: '',
    vaccination_summary: '',
    allergies: ''
  });

  const [owners, setOwners] = useState([]);
  const [vets, setVets] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const fetchCows = async () => {
    setLoading(true);
    try {
      let query = '';
      if (searchTerm) query += `search=${encodeURIComponent(searchTerm)}&`;
      if (statusFilter) query += `status=${statusFilter}&`;
      const res = await api.getCows(query);
      setCows(res.cows || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCows();
    // Load metadata for form
    if (isAdmin || isStaff) {
      Promise.all([api.getOwners(), api.getVets(), api.getFacilities()]).then(([o, v, f]) => {
        setOwners(o.owners || []);
        setVets(v.vets || []);
        setFacilities(f.facilities || []);
        if (o.owners?.length > 0) setFormData(prev => ({ ...prev, owner_id: o.owners[0].id }));
        if (v.vets?.length > 0) setFormData(prev => ({ ...prev, assigned_vet_id: v.vets[0].id }));
        if (f.facilities?.length > 0) setFormData(prev => ({ ...prev, facility_id: f.facilities[0].id }));
      }).catch(() => {});
    }
  }, [searchTerm, statusFilter]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegLoading(true);
    setRegError('');

    try {
      await api.registerCow(formData);
      setIsRegisterOpen(false);
      fetchCows();
    } catch (err) {
      setRegError(err.message || 'Registration failed.');
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Livestock Cow Registry</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Registered cattle profiles, RFID identities, and digital health passports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isAdmin || isStaff) && (
            <button
              onClick={() => setIsRegisterOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Cow</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by CowCare ID, RFID tag, ear tag, name, or breed..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 bg-slate-50 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="QUARANTINE">QUARANTINE</option>
            <option value="SOLD">SOLD</option>
            <option value="DECEASED">DECEASED</option>
          </select>

          <button
            onClick={fetchCows}
            className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cows Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="text-center py-16">
            <Loader2 className="w-8 h-8 text-emerald-800 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading cows database...</p>
          </div>
        ) : cows.length === 0 ? (
          <div className="text-center py-16 text-slate-400 space-y-2">
            <Activity className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold">No cattle found matching criteria.</p>
            <p className="text-xs">Try clearing search filters or registering a new cow.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Cow Identity</th>
                  <th className="py-3 px-4">Breed & Sex</th>
                  <th className="py-3 px-4">Owner / Farm</th>
                  <th className="py-3 px-4">Facility / Pen</th>
                  <th className="py-3 px-4">BCS / Weight</th>
                  <th className="py-3 px-4">Lactation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {cows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    {/* Identity */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          <img
                            src={c.photo_url || "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=100"}
                            alt={c.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{c.cowcare_id}</p>
                          <p className="text-[11px] text-emerald-800 font-semibold">{c.name || 'Unnamed'}</p>
                          <p className="text-[10px] text-slate-400">RFID: {c.rfid_tag}</p>
                        </div>
                      </div>
                    </td>

                    {/* Breed */}
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{c.breed}</p>
                      <p className="text-[10px] text-slate-400 capitalize">{c.sex.toLowerCase()} • {c.estimated_age_months} mos</p>
                    </td>

                    {/* Owner */}
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{c.owner_name}</p>
                      <p className="text-[10px] text-slate-400">{c.farm_name || 'Individual'}</p>
                    </td>

                    {/* Facility / Pen */}
                    <td className="py-3.5 px-4">
                      <p className="text-slate-700 font-medium">{c.facility_name}</p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-sm bg-slate-100 text-slate-600 font-semibold text-[10px]">
                        {c.pen_number}
                      </span>
                    </td>

                    {/* BCS & Weight */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">{c.current_bcs}</span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-sm ${
                          c.current_bcs < 2.5 ? 'bg-amber-100 text-amber-800' :
                          c.current_bcs > 3.75 ? 'bg-purple-100 text-purple-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {c.current_bcs < 2.5 ? 'Thin' : c.current_bcs > 3.75 ? 'Over' : 'Optimal'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{c.current_weight_kg} kg</p>
                    </td>

                    {/* Lactation */}
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-700 capitalize">{c.lactation_status.toLowerCase()}</p>
                      {c.lactation_status === 'LACTATING' && (
                        <p className="text-[11px] font-semibold text-teal-700">{c.daily_milk_production_litres} L/day</p>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        c.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        c.status === 'QUARANTINE' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {c.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => navigate(`/cows/${c.id}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                          title="Open Health Passport"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Passport</span>
                        </button>
                        <button
                          onClick={() => { setSelectedCowForSOS(c.id); setIsSOSOpen(true); }}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                          title="Trigger SOS for this cow"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cow Registration Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsRegisterOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Register New Cow & Health Passport
            </h3>

            {regError && (
              <div className="my-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-semibold">
                {regError}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CowCare ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. COW-2026-009"
                    value={formData.cowcare_id}
                    onChange={(e) => setFormData({ ...formData, cowcare_id: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">RFID Sensor Tag *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RFID-982000412399"
                    value={formData.rfid_tag}
                    onChange={(e) => setFormData({ ...formData, rfid_tag: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cow Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Clara"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Breed *</label>
                  <input
                    type="text"
                    required
                    placeholder="Holstein, Jersey..."
                    value={formData.breed}
                    onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ear Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. EAR-099"
                    value={formData.ear_tag}
                    onChange={(e) => setFormData({ ...formData, ear_tag: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Owner *</label>
                  <select
                    required
                    value={formData.owner_id}
                    onChange={(e) => setFormData({ ...formData, owner_id: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  >
                    {owners.map(o => (
                      <option key={o.id} value={o.id}>{o.full_name} ({o.farm_name})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Veterinarian</label>
                  <select
                    value={formData.assigned_vet_id}
                    onChange={(e) => setFormData({ ...formData, assigned_vet_id: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  >
                    <option value="">-- None --</option>
                    {vets.map(v => (
                      <option key={v.id} value={v.id}>{v.full_name} ({v.clinic_name})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Facility / Station</label>
                  <select
                    value={formData.facility_id}
                    onChange={(e) => setFormData({ ...formData, facility_id: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  >
                    <option value="">-- None --</option>
                    {facilities.map(f => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (kg) *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={formData.current_weight_kg}
                    onChange={(e) => setFormData({ ...formData, current_weight_kg: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">BCS (1.0 - 5.0) *</label>
                  <input
                    type="number"
                    step="0.25"
                    min="1.0"
                    max="5.0"
                    required
                    value={formData.current_bcs}
                    onChange={(e) => setFormData({ ...formData, current_bcs: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Lactation Status</label>
                  <select
                    value={formData.lactation_status}
                    onChange={(e) => setFormData({ ...formData, lactation_status: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  >
                    <option value="LACTATING">LACTATING</option>
                    <option value="DRY">DRY</option>
                    <option value="HEIFER">HEIFER</option>
                    <option value="BULL">BULL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Milk Yield (L/d)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.daily_milk_production_litres}
                    onChange={(e) => setFormData({ ...formData, daily_milk_production_litres: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Conditions / Health Notes</label>
                <textarea
                  rows={2}
                  placeholder="Medical history, treatments, known sensitivities..."
                  value={formData.existing_conditions}
                  onChange={(e) => setFormData({ ...formData, existing_conditions: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs sm:text-sm font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={regLoading}
                  className="px-5 py-2 bg-emerald-800 text-white rounded-lg text-xs sm:text-sm font-bold hover:bg-emerald-900 transition-colors cursor-pointer"
                >
                  {regLoading ? 'Registering...' : 'Register Cow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EmergencyModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        preselectedCowId={selectedCowForSOS}
        onSubmitted={() => fetchCows()}
      />
    </div>
  );
}
