import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { SimulatorTab } from './components/SimulatorTab';
import { TestSuiteTab } from './components/TestSuiteTab';
import { SupportCrmTab } from './components/SupportCrmTab';
import { UsersTab } from './components/UsersTab';
import { GroupsTab } from './components/GroupsTab';
import { TechniciansTab } from './components/TechniciansTab';
import { ConfigTab } from './components/ConfigTab';
import { ArchiveDocTab } from './components/ArchiveDocTab';
import { RotateCcw, Check, Sparkles } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('simulator');
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isResetting, setIsResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const fetchGlobalStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.pendingEnquiries === 'number') {
          setPendingCount(data.pendingEnquiries);
          return;
        }
      }
      // Fallback
      const fallbackRes = await fetch('/api/support-enquiries');
      if (fallbackRes.ok) {
        const data = await fallbackRes.json();
        const pending = (data.enquiries || []).filter((e: any) => e.status === 'pending').length;
        setPendingCount(pending);
      }
    } catch {
      // Gracefully silent on transient poll failure during startup/navigation
    }
  };

  useEffect(() => {
    fetchGlobalStats();
    const interval = setInterval(fetchGlobalStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleResetDatabase = async () => {
    if (!window.confirm('Reset database to clean default template? All active conversations will be cleared.')) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await fetch('/api/storage/reset', { method: 'POST' });
      if (res.ok) {
        setResetMessage('Database successfully reset to initial template state');
        fetchGlobalStats();
        setTimeout(() => setResetMessage(null), 3000);
      }
    } catch (err) {
      console.error('Reset error:', err);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#1E293B] flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Global Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingTicketsCount={pendingCount}
      />

      {/* Database Reset Toast */}
      {resetMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-700 text-white text-xs px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{resetMessage}</span>
        </div>
      )}

      {/* Main Tab View */}
      <main className="flex-1 pb-12">
        {activeTab === 'simulator' && <SimulatorTab onRefreshData={fetchGlobalStats} />}
        {activeTab === 'tests' && <TestSuiteTab />}
        {activeTab === 'support' && <SupportCrmTab />}
        {activeTab === 'users' && <UsersTab />}
        {activeTab === 'groups' && <GroupsTab />}
        {activeTab === 'technicians' && <TechniciansTab />}
        {activeTab === 'config' && <ConfigTab />}
        {activeTab === 'archive' && <ArchiveDocTab />}
      </main>

      {/* System Footer - Professional Polish Theme */}
      <footer className="bg-[#F8FAFC] border-t border-slate-200 text-xs text-slate-500 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Nigeria Property Ecosystem</span>
            <span className="text-slate-300">•</span>
            <span className="font-medium text-slate-600">Propsphere Community Layer</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500 font-mono text-[11px]">Node.js & Firestore</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-semibold text-slate-700">Environment: Production (Stable)</span>
            </div>
            <span className="text-slate-300">•</span>
            <button
              id="footer-reset-db-btn"
              onClick={handleResetDatabase}
              disabled={isResetting}
              className="text-slate-500 hover:text-rose-600 flex items-center gap-1 transition-colors font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isResetting ? 'Resetting DB...' : 'Reset Sandbox DB'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
