import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { storage } from './server/storage.js';
import { conversationEngine } from './server/conversationEngine.js';
import { whatsappService } from './server/whatsappService.js';
import { testHarnessService } from './server/testHarness.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middlewares
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ==========================================
  // 1. META WHATSAPP CLOUD API WEBHOOK ENDPOINTS
  // ==========================================

  // Webhook Verification (GET) - Handles both /webhook/whatsapp and /webhook/whatsapp/
  app.get(['/webhook/whatsapp', '/webhook/whatsapp/'], async (req, res) => {
    try {
      const mode = (req.query['hub.mode'] || req.query['mode']) as string | undefined;
      const token = (req.query['hub.verify_token'] || req.query['verify_token']) as string | undefined;
      const challenge = (req.query['hub.challenge'] || req.query['challenge']) as string | undefined;

      console.log(`[Meta Webhook GET Request received]: mode="${mode}", token="${token}", challenge="${challenge}"`);

      const verification = await whatsappService.verifyWebhook(mode, token, challenge);
      if (verification.status === 200) {
        // Must send challenge as plain text directly
        res.setHeader('Content-Type', 'text/plain');
        return res.status(200).send(verification.body);
      }
      return res.status(verification.status).send(verification.body);
    } catch (err: any) {
      console.error('Webhook verification error:', err);
      return res.status(500).send('Internal Server Error');
    }
  });

  // Incoming WhatsApp Messages Webhook (POST)
  app.post(['/webhook/whatsapp', '/webhook/whatsapp/'], async (req, res) => {
    try {
      const payload = req.body;
      const parsedMessages = whatsappService.parseWebhookPayload(payload);

      for (const msg of parsedMessages) {
        console.log(`[Incoming WhatsApp from ${msg.from}]: "${msg.messageText}"`);
        const result = await conversationEngine.processMessage(msg.from, msg.messageText, msg.messageId);

        // Send reply back to user via WhatsApp Cloud API
        if (result.replyText) {
          await whatsappService.sendTextMessage(msg.from, result.replyText);
        }
      }

      // Meta requires 200 OK immediately
      return res.status(200).json({ status: 'EVENT_RECEIVED' });
    } catch (err: any) {
      console.error('Webhook processing error:', err);
      return res.status(500).json({ error: 'Webhook processing failure' });
    }
  });

  // ==========================================
  // 2. DASHBOARD & SIMULATOR REST APIS
  // ==========================================

  // Health Check
  app.get('/api/health', async (_req, res) => {
    const config = await storage.getConfig();
    res.json({
      status: 'ok',
      botName: config.botName,
      whatsappConfigured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
      time: new Date().toISOString(),
    });
  });

  // Global Dashboard Stats
  app.get('/api/stats', async (_req, res) => {
    try {
      const enquiries = await storage.getAllSupportEnquiries();
      const users = await storage.getAllUsers();
      const conversations = await storage.getAllConversations();
      const technicians = await storage.getAllTechnicians();
      const groups = await storage.getAllGroups();
      const pending = enquiries.filter((e) => e.status === 'pending').length;

      res.json({
        success: true,
        pendingEnquiries: pending,
        totalEnquiries: enquiries.length,
        totalUsers: users.length,
        totalConversations: conversations.length,
        totalTechnicians: technicians.length,
        totalGroups: groups.length,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to compute stats' });
    }
  });

  // WhatsApp Simulator: simulate incoming message
  app.post('/api/simulator/send', async (req, res) => {
    try {
      const { phone, message } = req.body;
      if (!phone || !message) {
        return res.status(400).json({ error: 'phone and message are required' });
      }

      const result = await conversationEngine.processMessage(phone, message);
      return res.json({
        success: true,
        reply: result.replyText,
        user: result.user,
        conversation: result.conversation,
        createdEnquiry: result.createdEnquiry,
        technicianRegistered: result.technicianRegistered,
      });
    } catch (err: any) {
      console.error('Simulator error:', err);
      return res.status(500).json({ error: err?.message || 'Simulator error' });
    }
  });

  // Users
  app.get('/api/users', async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json({ users });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Conversations
  app.get('/api/conversations', async (_req, res) => {
    try {
      const conversations = await storage.getAllConversations();
      res.json({ conversations });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Messages for a conversation
  app.get('/api/conversations/:id/messages', async (req, res) => {
    try {
      const messages = await storage.getMessagesByConversation(req.params.id);
      res.json({ messages });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Support Enquiries (CRM)
  app.get('/api/support-enquiries', async (_req, res) => {
    try {
      const enquiries = await storage.getAllSupportEnquiries();
      res.json({ enquiries });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Update Support Enquiry
  app.put('/api/support-enquiries/:id', async (req, res) => {
    try {
      const updated = await storage.updateSupportEnquiry(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Enquiry not found' });
      }

      // If humanHandover status was explicitly updated, sync user & conversation
      if (typeof req.body.humanHandover === 'boolean') {
        const user = await storage.getUserById(updated.userId);
        if (user) {
          user.humanHandover = req.body.humanHandover;
          await storage.saveUser(user);
        }
        const conv = await storage.getConversation(updated.conversationId);
        if (conv) {
          conv.humanHandover = req.body.humanHandover;
          if (!req.body.humanHandover) {
            conv.currentState = 'MAIN_MENU';
          }
          await storage.saveConversation(conv);
        }
      }

      res.json({ enquiry: updated });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Agent Direct Reply to Enquiry
  app.post('/api/support-enquiries/:id/reply', async (req, res) => {
    try {
      const { message, agentName } = req.body;
      const enquiry = await storage.getSupportEnquiryById(req.params.id);
      if (!enquiry) {
        return res.status(404).json({ error: 'Enquiry not found' });
      }

      const formattedReply = `👨‍💼 Support Agent (${agentName || 'Propsphere Desk'}):\n${message}\n\n(Reply 0️⃣ at any time for Main Menu)`;

      // Log outgoing agent message
      await storage.logMessage({
        messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: enquiry.userId,
        conversationId: enquiry.conversationId,
        direction: 'outgoing',
        messageType: 'agent_reply',
        message: formattedReply,
        stateAtMessage: 'HUMAN_SUPPORT',
        timestamp: new Date().toISOString(),
        senderName: agentName || 'Support Agent',
      });

      // Send to WhatsApp
      await whatsappService.sendTextMessage(enquiry.whatsappNumber, formattedReply);

      // Update enquiry status to in_progress if pending
      if (enquiry.status === 'pending') {
        await storage.updateSupportEnquiry(enquiry.enquiryId, {
          status: 'in_progress',
          assignedAgentName: agentName || 'Support Agent',
        });
      }

      res.json({ success: true, message: 'Reply dispatched to WhatsApp' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Community Groups
  app.get('/api/groups', async (_req, res) => {
    try {
      const groups = await storage.getAllGroups();
      res.json({ groups });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  app.put('/api/groups/:id', async (req, res) => {
    try {
      const updated = await storage.updateGroup(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json({ group: updated });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Technicians Directory
  app.get('/api/technicians', async (_req, res) => {
    try {
      const technicians = await storage.getAllTechnicians();
      res.json({ technicians });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  app.post('/api/technicians', async (req, res) => {
    try {
      const tech = await storage.createTechnician({
        technicianId: `tech_${Date.now()}`,
        businessName: req.body.businessName,
        service: req.body.service,
        location: req.body.location,
        areasCovered: Array.isArray(req.body.areasCovered) ? req.body.areasCovered : [req.body.areasCovered || 'All Areas'],
        services: Array.isArray(req.body.services) ? req.body.services : [req.body.services || req.body.service],
        contact: req.body.contact,
        status: req.body.status || 'verified',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      res.json({ technician: tech });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  app.put('/api/technicians/:id', async (req, res) => {
    try {
      const updated = await storage.updateTechnician(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Technician not found' });
      }
      res.json({ technician: updated });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Configuration
  app.get('/api/config', async (_req, res) => {
    try {
      const config = await storage.getConfig();
      res.json({ config });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  app.put('/api/config', async (req, res) => {
    try {
      const updated = await storage.updateConfig(req.body);
      res.json({ config: updated });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Support Agents
  app.get('/api/agents', async (_req, res) => {
    try {
      const agents = await storage.getAllAgents();
      res.json({ agents });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Run Test Suite (20 scenarios)
  app.post('/api/test/run-all', async (_req, res) => {
    try {
      const results = await testHarnessService.runAllTests();
      res.json({ results });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // Reset database state for clean test runs
  app.post('/api/storage/reset', async (_req, res) => {
    try {
      await storage.resetStorage();
      res.json({ success: true, message: 'Database reset to initial template state' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // ==========================================
  // 3. VITE MIDDLEWARE & STATIC ASSET SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nigeria Property Ecosystem Server running on http://localhost:${PORT}`);
  });
}

startServer();
