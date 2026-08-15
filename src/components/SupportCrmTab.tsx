import React, { useState, useEffect } from 'react';
import {
  Phone,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  Send,
  RefreshCw,
  Tag,
  ShieldCheck,
  Bot,
  UserCheck,
} from 'lucide-react';
import { SupportEnquiryRecord, MessageRecord, SupportAgentRecord } from '../types';

export const SupportCrmTab: React.FC = () => {
  const [enquiries, setEnquiries] = useState<SupportEnquiryRecord[]>([]);
  const [selectedEnquiry, setSelectedEnquiry] = useState<SupportEnquiryRecord | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [agents, setAgents] = useState<SupportAgentRecord[]>([]);
  const [agentReplyText, setAgentReplyText] = useState('');
  const [selectedAgentName, setSelectedAgentName] = useState('Emmanuel (Lead Coordinator)');
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [enqRes, agentsRes] = await Promise.all([
        fetch('/api/support-enquiries'),
        fetch('/api/agents'),
      ]);
      const enqData = await enqRes.json();
      const agentsData = await agentsRes.json();

      setEnquiries(enqData.enquiries || []);
      setAgents(agentsData.agents || []);

      if (selectedEnquiry) {
        const refreshed = (enqData.enquiries || []).find(
          (e: SupportEnquiryRecord) => e.enquiryId === selectedEnquiry.enquiryId
        );
        if (refreshed) setSelectedEnquiry(refreshed);
      } else if (enqData.enquiries?.length > 0) {
        setSelectedEnquiry(enqData.enquiries[0]);
      }
    } catch (err) {
      console.error('Error fetching support CRM data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedEnquiry?.conversationId) {
      fetch(`/api/conversations/${selectedEnquiry.conversationId}/messages`)
        .then((res) => res.json())
        .then((data) => setMessages(data.messages || []))
        .catch((err) => console.error('Error loading conversation messages:', err));
    } else {
      setMessages([]);
    }
  }, [selectedEnquiry]);

  const handleUpdateStatus = async (status: string) => {
    if (!selectedEnquiry) return;
    try {
      const res = await fetch(`/api/support-enquiries/${selectedEnquiry.enquiryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.enquiry) {
        setSelectedEnquiry(data.enquiry);
        fetchData();
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleToggleHandover = async (enableHandover: boolean) => {
    if (!selectedEnquiry) return;
    try {
      const res = await fetch(`/api/support-enquiries/${selectedEnquiry.enquiryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ humanHandover: enableHandover }),
      });
      const data = await res.json();
      if (data.enquiry) {
        setSelectedEnquiry(data.enquiry);
        fetchData();
      }
    } catch (err) {
      console.error('Error toggling handover:', err);
    }
  };

  const handleSendAgentReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry || !agentReplyText.trim() || isSendingReply) return;

    setIsSendingReply(true);
    try {
      const res = await fetch(`/api/support-enquiries/${selectedEnquiry.enquiryId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: agentReplyText.trim(),
          agentName: selectedAgentName,
        }),
      });
      if (res.ok) {
        setAgentReplyText('');
        // Reload messages
        const msgRes = await fetch(`/api/conversations/${selectedEnquiry.conversationId}/messages`);
        const msgData = await msgRes.json();
        setMessages(msgData.messages || []);
        fetchData();
      }
    } catch (err) {
      console.error('Error sending agent reply:', err);
    } finally {
      setIsSendingReply(false);
    }
  };

  const filteredEnquiries = enquiries.filter((e) => {
    if (statusFilter === 'all') return true;
    return e.status === statusFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Phone className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Support & Human Handover CRM Desk</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage incoming stakeholder enquiries, take over live WhatsApp chats, and dispatch agent replies directly to users.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="refresh-crm-btn"
            onClick={fetchData}
            disabled={isLoading}
            className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl border border-slate-200 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Tickets</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tickets Queue */}
        <div className="lg:col-span-5 flex flex-col space-y-3">
          {/* Status filter tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {['all', 'pending', 'in_progress', 'resolved'].map((s) => (
              <button
                key={s}
                id={`filter-crm-${s}`}
                onClick={() => setStatusFilter(s)}
                className={`text-xs px-3 py-1.5 rounded-lg capitalize font-semibold transition-all ${
                  statusFilter === s
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>

          {filteredEnquiries.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-xs shadow-sm">
              No support enquiries found in this view.
            </div>
          )}

          <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredEnquiries.map((enq) => {
              const isSelected = selectedEnquiry?.enquiryId === enq.enquiryId;
              const isPending = enq.status === 'pending';

              return (
                <div
                  key={enq.enquiryId}
                  id={`ticket-card-${enq.enquiryId}`}
                  onClick={() => setSelectedEnquiry(enq)}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-all shadow-2xs ${
                    isSelected
                      ? 'bg-blue-50/50 border-blue-500 shadow-sm ring-1 ring-blue-500/30'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-700">
                      #{enq.enquiryId}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono ${
                        isPending
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : enq.status === 'in_progress'
                          ? 'bg-sky-50 text-sky-800 border border-sky-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {enq.status.replace('_', ' ')}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 truncate">
                    {enq.name || 'Unnamed User'}
                  </h4>

                  <p className="text-xs text-slate-600 truncate mt-0.5">{enq.message}</p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-slate-100">
                    <span className="font-mono text-slate-600">{enq.whatsappNumber}</span>
                    <span>
                      {new Date(enq.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Ticket & Chat Handover Workspace */}
        <div className="lg:col-span-7">
          {selectedEnquiry ? (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col h-[680px] shadow-sm">
              {/* Ticket Header */}
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      {selectedEnquiry.name} ({selectedEnquiry.whatsappNumber})
                    </h3>
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                      #{selectedEnquiry.enquiryId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 capitalize mt-0.5">
                    Category: <span className="text-slate-800 font-semibold">{selectedEnquiry.category?.replace('_', ' ') || 'General'}</span> | Type:{' '}
                    <span className="text-slate-800 font-semibold">{selectedEnquiry.enquiryType?.replace('_', ' ')}</span>
                  </p>
                </div>

                {/* Handover & Status Controls */}
                <div className="flex items-center gap-2">
                  <button
                    id="toggle-handover-btn"
                    onClick={() => handleToggleHandover(!selectedEnquiry.humanHandover)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all shadow-2xs ${
                      selectedEnquiry.humanHandover
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300'
                    }`}
                  >
                    {selectedEnquiry.humanHandover ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Human Mode Active</span>
                      </>
                    ) : (
                      <>
                        <Bot className="w-3.5 h-3.5" />
                        <span>Bot Mode (Take Over)</span>
                      </>
                    )}
                  </button>

                  <select
                    id="ticket-status-select"
                    value={selectedEnquiry.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="bg-white border border-slate-300 text-xs text-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Ticket Initial Request Banner */}
              <div className="bg-blue-50/60 px-4 py-2.5 border-b border-slate-200 text-xs text-slate-700">
                <span className="font-bold text-blue-900">Original Request:</span>{' '}
                <span className="italic text-slate-800">"{selectedEnquiry.message}"</span>
              </div>

              {/* Message Thread */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F8FAFC]">
                {messages.length === 0 ? (
                  <p className="text-center text-slate-400 text-xs py-8">No conversation messages recorded yet.</p>
                ) : (
                  messages.map((m) => {
                    const isUser = m.direction === 'incoming';
                    const isAgent = m.messageType === 'agent_reply';

                    return (
                      <div
                        key={m.messageId}
                        className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs ${
                            isUser
                              ? 'bg-white text-slate-800 rounded-tl-none border border-slate-200'
                              : isAgent
                              ? 'bg-amber-50 border border-amber-200 text-amber-950 rounded-tr-none'
                              : 'bg-blue-50 border border-blue-200 text-blue-950 rounded-tr-none'
                          }`}
                        >
                          <div className="text-[10px] font-bold mb-0.5 opacity-75">
                            {isUser ? m.senderName || 'Customer' : isAgent ? m.senderName || 'Support Agent' : 'Nigeria Property Bot'}
                          </div>
                          <div className="whitespace-pre-wrap">{m.message}</div>
                          <div className="text-[9px] text-right mt-1 opacity-60">
                            {new Date(m.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply Box */}
              <form
                onSubmit={handleSendAgentReply}
                className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Responding as: <strong className="text-slate-900">{selectedAgentName}</strong>
                  </span>
                  <span className="text-[11px] text-emerald-600 font-semibold">Direct WhatsApp Dispatch</span>
                </div>

                <div className="flex gap-2">
                  <input
                    id="agent-reply-input"
                    type="text"
                    value={agentReplyText}
                    onChange={(e) => setAgentReplyText(e.target.value)}
                    placeholder="Type human response to send directly to customer's WhatsApp..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    id="send-agent-reply-btn"
                    type="submit"
                    disabled={isSendingReply || !agentReplyText.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-xs h-[680px] flex items-center justify-center shadow-sm">
              Select an enquiry from the left to view details and message thread.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
