import React, { useState, useEffect } from 'react';
import {
  Settings,
  Copy,
  Check,
  Globe,
  Radio,
  Share2,
  Shield,
  Save,
  Terminal,
} from 'lucide-react';
import { AutomationConfigRecord } from '../types';

export const ConfigTab: React.FC = () => {
  const [config, setConfig] = useState<AutomationConfigRecord | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states
  const [botName, setBotName] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [whatsappChannel, setWhatsappChannel] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [facebook, setFacebook] = useState('');
  const [x, setX] = useState('');

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      if (data.config) {
        setConfig(data.config);
        setBotName(data.config.botName || '');
        setSupportPhone(data.config.supportPhone || '09020959061');
        setSupportEmail(data.config.supportEmail || '9jaecosystem@gmail.com');
        setWhatsappChannel(data.config.social?.whatsappChannel || '');
        setTiktok(data.config.social?.tiktok || '');
        setFacebook(data.config.social?.facebook || '');
        setX(data.config.social?.x || '');
      }
    } catch (err) {
      console.error('Error fetching config:', err);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const webhookUrl = `${window.location.origin}/webhook/whatsapp`;
  const verifyToken = config?.webhookVerifyToken || 'nigeria_prop_ecosystem_secret';

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botName,
          supportPhone,
          supportEmail,
          social: {
            whatsappChannel,
            tiktok,
            facebook,
            x,
            email: supportEmail,
          },
        }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        fetchConfig();
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error saving config:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Settings className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Meta WhatsApp Cloud API & System Setup</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Meta Cloud API Webhook configuration, verify tokens, hotlines, and ecosystem social handles.
          </p>
        </div>

        {saveSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-1.5 shadow-2xs">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Saved successfully!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Meta Webhook Integration Card */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Radio className="w-4 h-4 text-blue-600" />
                <span>Single Webhook Entry Point</span>
              </h3>
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                Active
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              In Meta Developer Portal &gt; WhatsApp &gt; Configuration &gt; Webhook, enter this exact Callback URL and Verify Token:
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Callback URL (Webhook Endpoint):</label>
                <div className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <code className="text-blue-700 font-mono text-[11px] font-semibold truncate">{webhookUrl}</code>
                  <button
                    id="copy-webhook-url-btn"
                    onClick={() => copyToClipboard(webhookUrl, 'webhookUrl')}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors shadow-2xs"
                  >
                    {copiedField === 'webhookUrl' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Verify Token (hub.verify_token):</label>
                <div className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <code className="text-blue-700 font-mono text-[11px] font-semibold truncate">{verifyToken}</code>
                  <button
                    id="copy-verify-token-btn"
                    onClick={() => copyToClipboard(verifyToken, 'verifyToken')}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors shadow-2xs"
                  >
                    {copiedField === 'verifyToken' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <h4 className="font-bold text-xs text-slate-800 mb-2">Meta Webhook Event Subscription:</h4>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="bg-blue-50 border border-blue-200 text-blue-800 px-2.5 py-1 rounded-lg font-mono font-semibold">
                  ✓ messages
                </span>
                <span className="bg-slate-50 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-lg font-mono font-medium">
                  ✓ message_status (optional)
                </span>
              </div>
            </div>
          </div>

          {/* Security & Env Credentials */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              <span>Environment Security (.env)</span>
            </h3>
            <p className="text-slate-500">
              All credentials remain server-side and never leak to the client bundle.
            </p>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-700 space-y-1">
              <div>WHATSAPP_TOKEN=EAABw...</div>
              <div>WHATSAPP_PHONE_NUMBER_ID=10034...</div>
              <div>WHATSAPP_VERIFY_TOKEN={verifyToken}</div>
              <div>WHATSAPP_API_VERSION=v20.0</div>
            </div>
          </div>
        </div>

        {/* Right Column: Editable System Configuration */}
        <div className="lg:col-span-6">
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>Ecosystem Hotlines & Social Handles</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Bot Name:</label>
                <input
                  type="text"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Property Owner Phone Hotline:</label>
                <input
                  type="text"
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-blue-700 font-mono focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Official Support Email:</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <h4 className="font-bold text-slate-800">Social Channels (About Us Section):</h4>

              <div>
                <label className="text-slate-600 font-semibold block mb-1">WhatsApp Channel Name:</label>
                <input
                  type="text"
                  value={whatsappChannel}
                  onChange={(e) => setWhatsappChannel(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-600 font-semibold block mb-1">TikTok:</label>
                  <input
                    type="text"
                    value={tiktok}
                    onChange={(e) => setTiktok(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-semibold block mb-1">Facebook URL / Handle:</label>
                  <input
                    type="text"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-semibold block mb-1">X (Twitter):</label>
                  <input
                    type="text"
                    value={x}
                    onChange={(e) => setX(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                id="save-config-btn"
                type="submit"
                disabled={isSaving}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving Changes...' : 'Save Configuration'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
