import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  RotateCcw,
  Smartphone,
  CheckCheck,
  User,
  ShieldAlert,
  ArrowLeft,
  Home,
  Sparkles,
} from 'lucide-react';
import { UserRecord, ConversationRecord, MessageRecord } from '../types';

interface SimulatorTabProps {
  onRefreshData?: () => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({ onRefreshData }) => {
  const [phoneNumber, setPhoneNumber] = useState('+2348021234567');
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [currentConv, setCurrentConv] = useState<ConversationRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const phonePresets = [
    { label: 'New User (Tade)', phone: '+2348011112233' },
    { label: 'Adepoju (Buyer)', phone: '+2348023456789' },
    { label: 'Kolawole (Realtor)', phone: '+2348034567890' },
    { label: 'Ade (Plumber)', phone: '+2348045678901' },
    { label: 'Chief Adeleke (Owner)', phone: '+2348056789012' },
  ];

  const quickChips = [
    { label: '👋 Hi / Start', text: 'Hi' },
    { label: '🏠 0 (Main Menu)', text: '0' },
    { label: '🔙 9 (Back)', text: '9' },
    { label: '1️⃣ Join Community', text: '1' },
    { label: '2️⃣ Customer Support', text: '2' },
    { label: '3️⃣ About Us', text: '3' },
    { label: '1️⃣ Buyer/Renter', text: '1' },
    { label: '2️⃣ Realtor Network', text: '2' },
    { label: '3️⃣ Technician Network', text: '3' },
    { label: '4️⃣ Property Owner Desk', text: '4' },
  ];

  const fetchHistory = async (phoneToFetch: string) => {
    try {
      const usersRes = await fetch('/api/users');
      if (!usersRes.ok) return;
      const usersData = await usersRes.json();
      const cleanTarget = phoneToFetch.replace(/[\s\-\+]/g, '');
      const matchedUser = (usersData.users || []).find(
        (u: UserRecord) => u.whatsappNumber.replace(/[\s\-\+]/g, '') === cleanTarget
      );

      if (matchedUser) {
        setCurrentUser(matchedUser);
        const convRes = await fetch('/api/conversations');
        if (convRes.ok) {
          const convData = await convRes.json();
          const matchedConv = (convData.conversations || []).find(
            (c: ConversationRecord) => c.userId === matchedUser.userId && c.status !== 'closed'
          );
          setCurrentConv(matchedConv || null);
        }

        if (matchedUser.currentConversationId) {
          const msgRes = await fetch(`/api/conversations/${matchedUser.currentConversationId}/messages`);
          if (msgRes.ok) {
            const msgData = await msgRes.json();
            setMessages(msgData.messages || []);
          }
        }
      } else {
        setCurrentUser(null);
        setCurrentConv(null);
        setMessages([]);
      }
    } catch {
      // Graceful error recovery
    }
  };

  useEffect(() => {
    fetchHistory(phoneNumber);
  }, [phoneNumber]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    setInputMessage('');
    setIsLoading(true);

    // Optimistic local add
    const tempMsg: MessageRecord = {
      messageId: `temp_${Date.now()}`,
      userId: currentUser?.userId || 'unknown',
      conversationId: currentConv?.conversationId || 'unknown',
      direction: 'incoming',
      messageType: 'text',
      message: text,
      stateAtMessage: currentConv?.currentState || 'NEW_USER',
      timestamp: new Date().toISOString(),
      senderName: currentUser?.name || 'Visitor',
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      const res = await fetch('/api/simulator/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneNumber,
          message: text,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.user);
        setCurrentConv(data.conversation);

        // Fetch refreshed full message list
        if (data.conversation?.conversationId) {
          const msgRes = await fetch(`/api/conversations/${data.conversation.conversationId}/messages`);
          const msgData = await msgRes.json();
          setMessages(msgData.messages || []);
        }

        onRefreshData?.();
      }
    } catch (err) {
      console.error('Error sending message to simulator:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSession = async () => {
    await handleSendMessage('0');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Smartphone className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Interactive WhatsApp Simulation Suite</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Test conversation state routing, stakeholder flows, 0 / 9 global navigation, and human handover in real-time.
            </p>
          </div>

          {/* Preset switchers */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Quick Test Profiles:</span>
            {phonePresets.map((preset) => (
              <button
                key={preset.phone}
                id={`preset-${preset.phone}`}
                onClick={() => setPhoneNumber(preset.phone)}
                className={`text-xs px-2.5 py-1.5 rounded-lg transition-all border font-medium ${
                  phoneNumber === preset.phone
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: WhatsApp Chat Phone Container */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden flex flex-col h-[700px]">
            {/* WhatsApp Phone Header */}
            <div className="bg-[#075E54] px-4 py-3.5 text-white flex items-center justify-between shrink-0 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#128C7E] flex items-center justify-center font-bold text-sm shadow-inner">
                  🇳🇬
                </div>
                <div>
                  <h3 className="font-bold text-sm leading-tight text-white">Nigeria Property Ecosystem</h3>
                  <p className="text-[11px] text-emerald-100 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                    <span>Official Meta Cloud API Bot</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="reset-chat-btn"
                  onClick={handleResetSession}
                  title="Send 0 to return to Main Menu"
                  className="p-1.5 rounded-full hover:bg-emerald-700 text-white text-xs flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sub-header Phone Selector */}
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-600 shrink-0">
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-medium text-slate-500">Active Phone:</span>
                <input
                  id="simulator-phone-input"
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="bg-white text-slate-800 font-mono text-xs px-2.5 py-0.5 rounded-md border border-slate-300 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => fetchHistory(phoneNumber)}
                className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold"
              >
                Sync
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#E5E7EB]/70">
              {messages.length === 0 && (
                <div className="text-center py-14 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3 text-blue-600 shadow-sm">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <p className="text-slate-800 text-sm font-semibold">Start conversation</p>
                  <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">
                    Send "Hi" or "Start" to trigger the first-time onboarding or returning user flow.
                  </p>
                  <div className="flex justify-center gap-2 mt-4">
                    <button
                      id="chip-start-hi"
                      onClick={() => handleSendMessage('Hi')}
                      className="bg-blue-600 text-white font-semibold px-4 py-1.5 rounded-lg text-xs hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      Say "Hi" 👋
                    </button>
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.direction === 'incoming';
                const isAgent = msg.messageType === 'agent_reply';

                return (
                  <div
                    key={msg.messageId}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                        isUser
                          ? 'bg-[#25D366] text-white rounded-tr-none'
                          : isAgent
                          ? 'bg-amber-50 border border-amber-200 text-amber-950 rounded-tl-none'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                      }`}
                    >
                      {isAgent && (
                        <div className="flex items-center gap-1 text-[10px] text-amber-700 font-bold mb-1">
                          <span>Support Specialist Reply</span>
                        </div>
                      )}
                      <div>{msg.message}</div>
                      <div
                        className={`text-[10px] mt-1.5 flex items-center justify-end gap-1 ${
                          isUser ? 'text-emerald-100' : isAgent ? 'text-amber-600' : 'text-slate-400'
                        }`}
                      >
                        <span>
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isUser && <CheckCheck className="w-3.5 h-3.5 text-emerald-100" />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start">
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-3.5 py-2 text-slate-500 text-xs flex items-center gap-2 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span>Nigeria Property Bot typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Chips */}
            <div className="bg-white border-t border-slate-200 p-2 overflow-x-auto whitespace-nowrap scrollbar-none flex gap-1.5">
              {quickChips.map((chip, idx) => (
                <button
                  key={idx}
                  id={`quick-chip-${idx}`}
                  onClick={() => handleSendMessage(chip.text)}
                  disabled={isLoading}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 transition-colors shrink-0"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="bg-white border-t border-slate-200 p-2.5 flex items-center gap-2 shrink-0"
            >
              <input
                id="simulator-text-input"
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type a message or option (e.g. 1, 0, 9)..."
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500"
              />
              <button
                id="simulator-send-btn"
                type="submit"
                disabled={isLoading || !inputMessage.trim()}
                className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white flex items-center justify-center transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Real-Time State & Routing Engine Inspector */}
        <div className="lg:col-span-5 space-y-4">
          {/* State Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Conversation State Machine</span>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-mono font-semibold ${
                  currentConv?.humanHandover
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                }`}
              >
                {currentConv?.humanHandover ? 'HUMAN_SUPPORT' : currentConv?.currentState || 'NEW_USER'}
              </span>
            </h3>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-700">
                <span className="text-slate-500 font-medium">User Registered Name:</span>
                <span className="font-bold text-slate-900">{currentUser?.name || '(Unregistered)'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-700">
                <span className="text-slate-500 font-medium">Assigned Category:</span>
                <span className="font-mono text-blue-700 font-bold uppercase bg-blue-50 px-2 py-0.5 rounded">
                  {currentUser?.category || 'unknown'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 text-slate-700">
                <span className="text-slate-500 font-medium">Human Handover:</span>
                <span className={currentConv?.humanHandover ? 'text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded' : 'text-slate-600'}>
                  {currentConv?.humanHandover ? 'ACTIVE (Bot Paused)' : 'Inactive (Bot Active)'}
                </span>
              </div>
              <div className="py-1.5 border-b border-slate-100">
                <div className="flex justify-between text-slate-700 mb-1">
                  <span className="text-slate-500 font-medium">Navigation Stack (for 9 Back):</span>
                  <span className="text-slate-700 font-mono text-[11px] bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    [{currentConv?.navigationStack?.join(' ➔ ') || 'empty'}]
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Navigation Control buttons */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                id="btn-quick-0"
                onClick={() => handleSendMessage('0')}
                className="flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold py-2 rounded-xl transition-colors shadow-2xs"
              >
                <Home className="w-3.5 h-3.5 text-blue-600" />
                <span>Press 0 (Main Menu)</span>
              </button>
              <button
                id="btn-quick-9"
                onClick={() => handleSendMessage('9')}
                className="flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold py-2 rounded-xl transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />
                <span>Press 9 (Back)</span>
              </button>
            </div>
          </div>

          {/* Global Nav Logic Card */}
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
            <p className="text-xs text-blue-900 font-bold mb-1 flex items-center gap-1.5">
              <span>Navigation Control Architecture</span>
            </p>
            <p className="text-[11px] text-blue-700 leading-relaxed">
              <strong>[0]</strong> Maps directly to root state from any menu depth • <strong>[9]</strong> Pops conversation navigation stack safely.
            </p>
          </div>

          {/* Quick Specifications Reference */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-xs text-slate-700 space-y-2.5">
            <h4 className="font-bold text-slate-900 text-sm">Specification Checklist</h4>
            <ul className="space-y-2 list-disc pl-4 text-slate-600">
              <li>
                <strong className="text-slate-800">Buyer/Renter Rule:</strong> Directed to BOTH Buyer/Renter Q&A + House Hunter groups.
              </li>
              <li>
                <strong className="text-slate-800">Property Owner Line:</strong> Routes to direct phone: <code className="text-blue-700 font-bold font-mono bg-blue-50 px-1.5 py-0.5 rounded">09020959061</code>.
              </li>
              <li>
                <strong className="text-slate-800">Technicians:</strong> Displays intro format template & directory onboarding.
              </li>
              <li>
                <strong className="text-slate-800">Global Navigation:</strong> 0 always returns to Main Menu; 9 navigates one level back.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
