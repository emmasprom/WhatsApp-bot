import {
  UserRecord,
  ConversationRecord,
  MessageRecord,
  SupportEnquiryRecord,
  TechnicianRecord,
  SupportAgentRecord,
  CommunityGroupRecord,
  AutomationConfigRecord,
} from '../src/types.js';

// In-Memory Storage Cache with Firestore compatibility structure
class StorageService {
  private users: Map<string, UserRecord> = new Map();
  private conversations: Map<string, ConversationRecord> = new Map();
  private messages: MessageRecord[] = [];
  private supportEnquiries: Map<string, SupportEnquiryRecord> = new Map();
  private technicians: Map<string, TechnicianRecord> = new Map();
  private supportAgents: Map<string, SupportAgentRecord> = new Map();
  private groups: Map<string, CommunityGroupRecord> = new Map();
  private config: AutomationConfigRecord;

  constructor() {
    // Default Automation Configuration
    this.config = {
      botName: 'Nigeria Property Ecosystem Bot',
      supportPhone: '09020959061',
      supportEmail: '9jaecosystem@gmail.com',
      defaultState: 'NEW_USER',
      social: {
        whatsappChannel: 'Nigeria Property Ecosystem (Propsphere)',
        tiktok: '@9jaecosystem',
        facebook: 'https://facebook.com/NigeriaPropertyEcosystem',
        x: '@9jaecosystem',
        email: '9jaecosystem@gmail.com',
      },
      webhookVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN || 'nigeria_prop_ecosystem_secret',
      whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    };

    this.seedInitialData();
  }

  private seedInitialData() {
    // Initial Community Groups as specified in Archive
    const defaultGroups: CommunityGroupRecord[] = [
      {
        groupId: 'buyer_renter_qa',
        name: 'Buyer & Renter Q&A',
        category: 'buyer_renter',
        type: 'qa_discussion',
        description: 'A community for property questions, discussions, advice and guidance.',
        joinUrl: 'https://chat.whatsapp.com/NG-Buyer-Renter-QA-9jaEcosystem',
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        groupId: 'house_hunter',
        name: 'House Hunter Group',
        category: 'buyer_renter',
        type: 'property_leads',
        description: 'A community for people actively searching for houses and property opportunities.',
        joinUrl: 'https://chat.whatsapp.com/NG-House-Hunter-9jaEcosystem',
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        groupId: 'realtor_cobroking',
        name: 'Realtor & Co-broking Network',
        category: 'realtor_cobroker',
        type: 'networking_deals',
        description: 'Exclusive network for realtors, agents and co-brokers to collaborate and share opportunities.',
        joinUrl: 'https://chat.whatsapp.com/NG-Realtor-Cobrokers-9jaEcosystem',
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        groupId: 'technician',
        name: 'Technician Network',
        category: 'technician',
        type: 'artisans_services',
        description: 'Network for plumbers, electricians, AC techs, painters, builders and carpenters across Nigeria.',
        joinUrl: 'https://chat.whatsapp.com/NG-Technicians-Network-9jaEcosystem',
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    defaultGroups.forEach((g) => this.groups.set(g.groupId, g));

    // Initial Support Agents
    const defaultAgents: SupportAgentRecord[] = [
      {
        agentId: 'agent_emmanuel',
        name: 'Emmanuel (Lead Coordinator)',
        email: 'emmanuel@propsphere.ng',
        phone: '09020959061',
        role: 'admin',
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        agentId: 'agent_chioma',
        name: 'Chioma (Customer Care & Realtor Desk)',
        email: 'chioma@propsphere.ng',
        phone: '08031234567',
        role: 'support_agent',
        active: true,
        createdAt: new Date().toISOString(),
      },
    ];

    defaultAgents.forEach((a) => this.supportAgents.set(a.agentId, a));

    // Seed Initial Sample Technicians
    const sampleTechs: TechnicianRecord[] = [
      {
        technicianId: 'tech_ade_plumbing',
        businessName: 'Ade Plumbing Services',
        service: 'Plumbing & Pipe Repairs',
        location: 'Ibadan',
        areasCovered: ['Bodija', 'Akobo', 'Jericho', 'Ring Road'],
        services: ['Plumbing installation', 'Repairs', 'Leakage detection', 'Maintenance'],
        contact: '08023456789',
        status: 'verified',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        technicianId: 'tech_tunde_electrical',
        businessName: 'Tunde Spark Electricals',
        service: 'Electrical & Inverter Setup',
        location: 'Lagos',
        areasCovered: ['Lekki', 'Ikeja', 'Yaba', 'Surulere'],
        services: ['Wiring', 'Inverter & Solar Installation', 'Fault troubleshooting', 'Pre-paid meter setup'],
        contact: '08098765432',
        status: 'verified',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    sampleTechs.forEach((t) => this.technicians.set(t.technicianId, t));
  }

  // --- Users ---
  public async getUserByPhone(whatsappNumber: string): Promise<UserRecord | null> {
    const cleanNumber = whatsappNumber.replace(/[\s\-\+]/g, '');
    for (const user of this.users.values()) {
      if (user.whatsappNumber.replace(/[\s\-\+]/g, '') === cleanNumber) {
        return { ...user };
      }
    }
    return null;
  }

  public async getUserById(userId: string): Promise<UserRecord | null> {
    const user = this.users.get(userId);
    return user ? { ...user } : null;
  }

  public async saveUser(user: UserRecord): Promise<UserRecord> {
    const updated = {
      ...user,
      updatedAt: new Date().toISOString(),
    };
    this.users.set(user.userId, updated);
    return { ...updated };
  }

  public async getAllUsers(): Promise<UserRecord[]> {
    return Array.from(this.users.values()).sort(
      (a, b) => new Date(b.lastMessageAt || b.updatedAt).getTime() - new Date(a.lastMessageAt || a.updatedAt).getTime()
    );
  }

  // --- Conversations ---
  public async getConversation(conversationId: string): Promise<ConversationRecord | null> {
    const conv = this.conversations.get(conversationId);
    return conv ? { ...conv } : null;
  }

  public async getActiveConversationByUser(userId: string): Promise<ConversationRecord | null> {
    for (const conv of this.conversations.values()) {
      if (conv.userId === userId && conv.status !== 'closed') {
        return { ...conv };
      }
    }
    return null;
  }

  public async saveConversation(conversation: ConversationRecord): Promise<ConversationRecord> {
    const updated = {
      ...conversation,
      lastActivityAt: new Date().toISOString(),
    };
    this.conversations.set(conversation.conversationId, updated);
    return { ...updated };
  }

  public async getAllConversations(): Promise<ConversationRecord[]> {
    return Array.from(this.conversations.values()).sort(
      (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
    );
  }

  // --- Messages ---
  public async logMessage(message: MessageRecord): Promise<MessageRecord> {
    this.messages.push(message);
    return message;
  }

  public async getMessagesByConversation(conversationId: string): Promise<MessageRecord[]> {
    return this.messages
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  public async getAllMessages(): Promise<MessageRecord[]> {
    return [...this.messages].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  // --- Support Enquiries ---
  public async createSupportEnquiry(enquiry: SupportEnquiryRecord): Promise<SupportEnquiryRecord> {
    this.supportEnquiries.set(enquiry.enquiryId, enquiry);
    return { ...enquiry };
  }

  public async updateSupportEnquiry(
    enquiryId: string,
    updates: Partial<SupportEnquiryRecord>
  ): Promise<SupportEnquiryRecord | null> {
    const existing = this.supportEnquiries.get(enquiryId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.supportEnquiries.set(enquiryId, updated);
    return { ...updated };
  }

  public async getAllSupportEnquiries(): Promise<SupportEnquiryRecord[]> {
    return Array.from(this.supportEnquiries.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public async getSupportEnquiryById(enquiryId: string): Promise<SupportEnquiryRecord | null> {
    const item = this.supportEnquiries.get(enquiryId);
    return item ? { ...item } : null;
  }

  // --- Technicians ---
  public async createTechnician(tech: TechnicianRecord): Promise<TechnicianRecord> {
    this.technicians.set(tech.technicianId, tech);
    return { ...tech };
  }

  public async updateTechnician(
    technicianId: string,
    updates: Partial<TechnicianRecord>
  ): Promise<TechnicianRecord | null> {
    const existing = this.technicians.get(technicianId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.technicians.set(technicianId, updated);
    return { ...updated };
  }

  public async getAllTechnicians(): Promise<TechnicianRecord[]> {
    return Array.from(this.technicians.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // --- Groups ---
  public async getAllGroups(): Promise<CommunityGroupRecord[]> {
    return Array.from(this.groups.values());
  }

  public async getGroup(groupId: string): Promise<CommunityGroupRecord | null> {
    const g = this.groups.get(groupId);
    return g ? { ...g } : null;
  }

  public async updateGroup(
    groupId: string,
    updates: Partial<CommunityGroupRecord>
  ): Promise<CommunityGroupRecord | null> {
    const existing = this.groups.get(groupId);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.groups.set(groupId, updated);
    return { ...updated };
  }

  // --- Support Agents ---
  public async getAllAgents(): Promise<SupportAgentRecord[]> {
    return Array.from(this.supportAgents.values());
  }

  public async createAgent(agent: SupportAgentRecord): Promise<SupportAgentRecord> {
    this.supportAgents.set(agent.agentId, agent);
    return { ...agent };
  }

  // --- Configuration ---
  public async getConfig(): Promise<AutomationConfigRecord> {
    return { ...this.config };
  }

  public async updateConfig(updates: Partial<AutomationConfigRecord>): Promise<AutomationConfigRecord> {
    this.config = {
      ...this.config,
      ...updates,
      social: {
        ...this.config.social,
        ...(updates.social || {}),
      },
    };
    return { ...this.config };
  }

  // Reset / Clear state (for testing)
  public async resetStorage(): Promise<void> {
    this.users.clear();
    this.conversations.clear();
    this.messages = [];
    this.supportEnquiries.clear();
    this.technicians.clear();
    this.supportAgents.clear();
    this.groups.clear();
    this.seedInitialData();
  }
}

export const storage = new StorageService();
