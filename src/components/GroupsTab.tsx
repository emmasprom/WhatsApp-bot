import React, { useState, useEffect } from 'react';
import { Layers, Edit3, Check, ExternalLink, RefreshCw } from 'lucide-react';
import { CommunityGroupRecord } from '../types';

export const GroupsTab: React.FC = () => {
  const [groups, setGroups] = useState<CommunityGroupRecord[]>([]);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchGroups = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/groups');
      const data = await res.json();
      setGroups(data.groups || []);
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleStartEdit = (group: CommunityGroupRecord) => {
    setEditingGroupId(group.groupId);
    setEditUrl(group.joinUrl);
    setEditDesc(group.description);
    setSaveSuccess(false);
  };

  const handleSaveEdit = async (groupId: string) => {
    try {
      const res = await fetch(`/api/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          joinUrl: editUrl,
          description: editDesc,
        }),
      });
      if (res.ok) {
        setEditingGroupId(null);
        setSaveSuccess(true);
        fetchGroups();
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error saving group:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">WhatsApp Community Groups Configuration</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage official WhatsApp group invite URLs stored dynamically in the database without code modification.
          </p>
        </div>

        <button
          onClick={fetchGroups}
          disabled={isLoading}
          className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl border border-slate-200 transition-colors shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Reload Groups</span>
        </button>
      </div>

      {saveSuccess && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 shadow-2xs font-semibold">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Community group invite link updated successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {groups.map((group) => {
          const isEditing = editingGroupId === group.groupId;

          return (
            <div
              key={group.groupId}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 transition-all shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs text-blue-700 font-bold uppercase bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {group.category.replace('_', ' ')}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono ${
                      group.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {group.active ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{group.name}</h3>

                {isEditing ? (
                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Description:</label>
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">WhatsApp Join URL:</label>
                      <input
                        type="text"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-blue-700 font-mono focus:outline-none focus:border-blue-500 focus:bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{group.description}</p>
                    <div className="mt-4 p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-blue-700 font-medium truncate text-[11px]">
                        {group.joinUrl}
                      </span>
                      <a
                        href={group.joinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-blue-600 p-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end gap-2">
                {isEditing ? (
                  <>
                    <button
                      onClick={() => setEditingGroupId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveEdit(group.groupId)}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Link</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleStartEdit(group)}
                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-200 shadow-2xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Edit Group Link</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
