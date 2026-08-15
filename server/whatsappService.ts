import { storage } from './storage.js';

export interface MetaIncomingMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: {
    body: string;
  };
}

export interface MetaWebhookPayload {
  object: string;
  entry?: Array<{
    id: string;
    changes: Array<{
      value: {
        messaging_product: string;
        metadata: {
          display_phone_number: string;
          phone_number_id: string;
        };
        contacts?: Array<{
          profile: {
            name: string;
          };
          wa_id: string;
        }>;
        messages?: MetaIncomingMessage[];
      };
      field: string;
    }>;
  }>;
}

export class WhatsAppService {
  /**
   * Verify Webhook GET request from Meta
   */
  public async verifyWebhook(
    mode: string | undefined,
    token: string | undefined,
    challenge: string | undefined
  ): Promise<{ status: number; body: string }> {
    const config = await storage.getConfig();
    const configuredToken = (process.env.WHATSAPP_VERIFY_TOKEN || config.webhookVerifyToken || 'nigeria_prop_ecosystem_secret').trim();
    const receivedToken = (token || '').trim();

    if (mode && token) {
      if (mode === 'subscribe' && receivedToken === configuredToken) {
        console.log('[WhatsApp Webhook Verified Successfully]');
        return { status: 200, body: challenge || '' };
      } else {
        console.warn(`[WhatsApp Webhook Verification Failed: received "${receivedToken}", expected "${configuredToken}"]`);
        return { status: 403, body: 'Forbidden: Verification token mismatch' };
      }
    }
    return { status: 400, body: 'Bad Request' };
  }

  /**
   * Parse incoming messages from Meta Webhook POST payload
   */
  public parseWebhookPayload(payload: MetaWebhookPayload): Array<{
    from: string;
    messageText: string;
    messageId: string;
    profileName?: string;
  }> {
    const results: Array<{
      from: string;
      messageText: string;
      messageId: string;
      profileName?: string;
    }> = [];

    if (payload.object === 'whatsapp_business_account' && payload.entry) {
      for (const entry of payload.entry) {
        for (const change of entry.changes || []) {
          const value = change.value;
          if (value?.messages) {
            for (const msg of value.messages) {
              if (msg.type === 'text' && msg.text?.body) {
                const contact = value.contacts?.find((c) => c.wa_id === msg.from);
                results.push({
                  from: msg.from,
                  messageText: msg.text.body,
                  messageId: msg.id,
                  profileName: contact?.profile?.name,
                });
              }
            }
          }
        }
      }
    }

    return results;
  }

  /**
   * Send WhatsApp text message using Meta Graph API
   */
  public async sendTextMessage(to: string, messageText: string): Promise<{ success: boolean; response?: any; error?: string }> {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const apiVersion = process.env.WHATSAPP_API_VERSION || 'v20.0';

    // If Meta Cloud API token is not yet provided, record simulated delivery safely
    if (!token || !phoneNumberId) {
      console.log(`[SIMULATED WHATSAPP OUTGOING] To: ${to} | Text: "${messageText.substring(0, 60)}..."`);
      return {
        success: true,
        response: {
          simulated: true,
          recipient: to,
          messagePreview: messageText.substring(0, 100),
          status: 'delivered_to_simulator',
        },
      };
    }

    try {
      const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: to.replace(/[\s\-\+]/g, ''),
          type: 'text',
          text: {
            preview_url: false,
            body: messageText,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        console.error('[Meta WhatsApp API Error]:', data);
        return { success: false, error: data?.error?.message || 'Meta API delivery failed', response: data };
      }

      return { success: true, response: data };
    } catch (err: any) {
      console.error('[Meta WhatsApp Network Error]:', err);
      return { success: false, error: err?.message || 'Network error' };
    }
  }
}

export const whatsappService = new WhatsAppService();
