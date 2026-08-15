import React, { useState, useEffect } from 'react';
import { Users, Search, RefreshCw, UserCheck, Smartphone, Clock } from 'lucide-react';
import { UserRecord, ConversationRecord } from '../types';

export const UsersTab: React.FC = () => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [uRes, cRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/conversations'),
      ]);
      const uData = await uRes.json();
      const cData = await cRes.json();
      setUsers(uData.users || []);
      setConversations(cData.conversations || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.whatsappNumber || '').includes(q) ||
      (u.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Registered Users & Conversation State Engine</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time inspection of users, category tagging, current conversation states, and active navigation stacks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              id="search-users-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone or category..."
              className="bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white shadow-2xs"
            />
          </div>
          <button
            onClick={fetchData}
            disabled={isLoading}
            className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">User & Contact</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Current State</th>
                <th className="px-4 py-3.5">Handover Mode</th>
                <th className="px-4 py-3.5">Navigation Stack</th>
                <th className="px-4 py-3.5">Last Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    No users recorded in the database yet. Send a message in the simulator or run the test suite.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const conv = conversations.find((c) => c.userId === user.userId);

                  return (
                    <tr key={user.userId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">
                          {user.name || <span className="text-slate-400 italic">Unregistered</span>}
                        </div>
                        <div className="font-mono text-[11px] text-blue-700 font-semibold">{user.whatsappNumber}</div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-0.5 rounded-full font-mono text-[11px] uppercase font-semibold">
                          {user.category || 'unknown'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-mono text-[11px] font-bold">
                          {conv?.currentState || user.currentState || 'NEW_USER'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {conv?.humanHandover || user.humanHandover ? (
                          <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold text-[10px]">
                            HUMAN ACTIVE
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-[11px]">Bot Auto</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                        {conv?.navigationStack?.length ? (
                          <span>[{conv.navigationStack.join(' ➔ ')}]</span>
                        ) : (
                          <span className="text-slate-400">(empty)</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-slate-500 font-mono">
                        {user.lastMessageAt ? (
                          new Date(user.lastMessageAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
