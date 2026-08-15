import React, { useState } from 'react';
import { FileText, Copy, Check, Download, BookOpen, Layers } from 'lucide-react';

export const ArchiveDocTab: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const masterPromptText = `MASTER PROJECT ARCHIVE PROMPT

PROJECT TITLE:
Nigeria Property Ecosystem — WhatsApp Automation System

PROJECT OWNER / CONTEXT:
We are building a professional WhatsApp automation system for Nigeria Property Ecosystem, which is the ecosystem/community layer of Propsphere.

IMPORTANT:
This project MUST NOT use n8n.

The automation should be built as a custom application using:
- Meta WhatsApp Cloud API
- Node.js
- Express.js
- Firebase Firestore
- Firebase Admin SDK
- A custom admin/support dashboard
- Secure server-side environment variables and credentials

==================================================
1. MAIN OBJECTIVE & AUDIENCE
==================================================
The ecosystem serves:
1. Buyers
2. Renters
3. Property Owners / Landlords
4. Realtors & Co-brokers
5. Technicians

The system uses ONE WhatsApp entry point through the Meta WhatsApp Cloud API (/webhook/whatsapp).
All users enter through the same webhook and are routed internally based on their responses.

==================================================
2. CORE BUSINESS RULES
==================================================
- First-time user greeting: Collects name before proceeding to Main Menu.
- Returning user: Recognized by phone number; greets by name without re-asking.
- Global 0: Return directly to Main Menu from any state.
- Global 9: Pop navigation stack to previous state.
- Buyer/Renter: DIRECTED TO BOTH GROUPS (Buyer & Renter Q&A + House Hunter Group).
- Realtor/Co-broker: Directed to Realtor & Co-broking WhatsApp network.
- Technician: Directed to Technician Network and presented with introduction template format.
- Property Owner: Provided direct phone line 09020959061 and routed to property desk.
- Customer Support: 5 categories (Property Search, Property Owner, Realtor, Technician, General). Automatically creates ticket and enables human handover.
- About Us: Presents Propsphere connection and all verified social handles.`;

  const handleCopy = () => {
    navigator.clipboard.writeText(masterPromptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    const blob = new Blob([masterPromptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Nigeria_Property_Ecosystem_Project_Master_Prompt.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Master Project Specification & Archive</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Official system architecture documentation and exportable master prompt.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="copy-master-prompt-btn"
            onClick={handleCopy}
            className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 transition-colors shadow-2xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy Master Prompt'}</span>
          </button>

          <button
            id="download-master-prompt-btn"
            onClick={handleDownload}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .txt</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3 text-xs text-slate-500">
          <span className="font-mono text-blue-700 font-bold bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
            Nigeria_Property_Ecosystem_Project_Master_Prompt.txt
          </span>
          <span className="font-medium text-slate-400">Saved Project Archive</span>
        </div>

        <pre className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-800 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[560px]">
          {masterPromptText}
        </pre>
      </div>
    </div>
  );
};
