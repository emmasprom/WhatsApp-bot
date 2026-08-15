import React, { useState, useEffect } from 'react';
import { Wrench, Plus, CheckCircle, Search, MapPin, Phone, RefreshCw } from 'lucide-react';
import { TechnicianRecord } from '../types';

export const TechniciansTab: React.FC = () => {
  const [technicians, setTechnicians] = useState<TechnicianRecord[]>([]);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [formBusiness, setFormBusiness] = useState('');
  const [formService, setFormService] = useState('');
  const [formLocation, setFormLocation] = useState('Ibadan');
  const [formAreas, setFormAreas] = useState('Bodija, Akobo, Jericho');
  const [formContact, setFormContact] = useState('080');

  const fetchTechnicians = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/technicians');
      const data = await res.json();
      setTechnicians(data.technicians || []);
    } catch (err) {
      console.error('Error loading technicians:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTechnicians();
  }, []);

  const handleAddTechnician = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/technicians', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: formBusiness,
          service: formService,
          location: formLocation,
          areasCovered: formAreas.split(',').map((a) => a.trim()),
          services: [formService],
          contact: formContact,
          status: 'verified',
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setFormBusiness('');
        setFormService('');
        fetchTechnicians();
      }
    } catch (err) {
      console.error('Error adding technician:', err);
    }
  };

  const filteredTechs = technicians.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.businessName.toLowerCase().includes(q) ||
      t.service.toLowerCase().includes(q) ||
      t.location.toLowerCase().includes(q) ||
      t.areasCovered.some((a) => a.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Wrench className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Technician & Artisan Directory</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Registered plumbers, electricians, AC techs, painters, and carpenters onboarded via WhatsApp.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trade, area or city..."
              className="bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white shadow-2xs"
            />
          </div>

          <button
            id="add-tech-btn"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Artisan</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTechs.map((tech) => (
          <div
            key={tech.technicianId}
            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded font-mono text-[11px] font-bold">
                  {tech.service}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-600" />
                  <span>{tech.status?.toUpperCase() || 'VERIFIED'}</span>
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-1">{tech.businessName}</h3>

              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span className="font-semibold text-slate-800">{tech.location}</span>
              </div>

              <div className="mt-3">
                <span className="text-[11px] font-bold text-slate-500">Coverage Areas:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {tech.areasCovered.map((area, i) => (
                    <span
                      key={i}
                      className="bg-slate-50 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[11px] font-medium"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Direct Contact:</span>
              <a
                href={`tel:${tech.contact}`}
                className="font-mono text-blue-700 font-bold hover:underline flex items-center gap-1 bg-blue-50 px-2 py-1 rounded border border-blue-100"
              >
                <Phone className="w-3 h-3" />
                <span>{tech.contact}</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Add Technician Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-4">Register New Technician</h3>
            <form onSubmit={handleAddTechnician} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Business Name:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ade Plumbing Services"
                  value={formBusiness}
                  onChange={(e) => setFormBusiness(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Service / Trade:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Plumbing & Pipe Repairs"
                  value={formService}
                  onChange={(e) => setFormService(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">City / State Location:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ibadan"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Areas Covered (comma separated):</label>
                <input
                  type="text"
                  placeholder="e.g. Bodija, Akobo, Jericho"
                  value={formAreas}
                  onChange={(e) => setFormAreas(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Contact Phone:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 08023456789"
                  value={formContact}
                  onChange={(e) => setFormContact(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-500 font-semibold hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-sm"
                >
                  Save Technician
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
