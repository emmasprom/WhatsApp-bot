import React from 'react';
import {
  MessageSquareCode,
  CheckCircle2,
  Phone,
  Layers,
  Users,
  Wrench,
  Settings,
  FileText,
  Radio,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingTicketsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  pendingTicketsCount,
}) => {
  const navItems = [
    { id: 'simulator', label: 'WhatsApp Simulator', icon: MessageSquareCode },
    { id: 'tests', label: '20-Scenario Verification', icon: CheckCircle2 },
    {
      id: 'support',
      label: 'Support CRM Desk',
      icon: Phone,
      badge: pendingTicketsCount > 0 ? pendingTicketsCount : undefined,
    },
    { id: 'users', label: 'Users & State Engine', icon: Users },
    { id: 'groups', label: 'Community Groups', icon: Layers },
    { id: 'technicians', label: 'Technician Directory', icon: Wrench },
    { id: 'config', label: 'Meta Webhook & Settings', icon: Settings },
    { id: 'archive', label: 'Project Master Archive', icon: FileText },
  ];

  return (
    <header className="bg-[#0F172A] border-b border-slate-800 text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8] text-slate-950 flex items-center justify-center font-bold text-lg shadow-md">
              N
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base tracking-tight">
                  Nigeria Property Ecosystem
                </span>
                <span className="text-[#94A3B8] font-light text-xs ml-1">v1.0.4</span>
                <span className="bg-blue-500/20 text-[#38BDF8] border border-blue-400/30 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full hidden sm:inline-block">
                  Propsphere
                </span>
              </div>
              <p className="text-xs text-slate-400">Meta WhatsApp Cloud API Automation & CRM</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-medium text-slate-200">System Online</span>
            </div>
            <div className="hidden lg:block h-5 w-px bg-slate-700"></div>
            <div className="hidden sm:flex items-center gap-2 bg-slate-800/80 border border-slate-700/80 px-3 py-1.5 rounded-lg text-xs text-slate-300">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              <span>Webhook:</span>
              <code className="text-[#38BDF8] font-mono font-medium">/webhook/whatsapp</code>
            </div>
          </div>
        </div>

        {/* Scrollable Navigation Tabs */}
        <div className="flex space-x-1.5 overflow-x-auto pb-2.5 pt-1 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap transition-all relative ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm font-semibold ring-1 ring-blue-400/50'
                    : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                      isActive ? 'bg-white text-blue-700' : 'bg-emerald-500 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
