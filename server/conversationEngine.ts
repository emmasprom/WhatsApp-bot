import {
  UserRecord,
  ConversationRecord,
  ConversationState,
  ProcessMessageResult,
  SupportEnquiryType,
  SupportEnquiryRecord,
  TechnicianRecord,
} from '../src/types.js';
import { storage } from './storage.js';

export class ConversationEngine {
  /**
   * Main entry point to process an incoming message from a WhatsApp user
   */
  public async processMessage(
    whatsappNumber: string,
    rawMessage: string,
    whatsappMessageId?: string
  ): Promise<ProcessMessageResult> {
    const text = rawMessage.trim();
    const cleanNumber = whatsappNumber.trim();

    // 1. Fetch or create User
    let user = await storage.getUserByPhone(cleanNumber);
    const isFirstTime = !user || !user.nameProvided || !user.name;

    if (!user) {
      const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newConvId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      user = {
        userId: newUserId,
        whatsappNumber: cleanNumber,
        name: '',
        nameProvided: false,
        category: 'unknown',
        currentConversationId: newConvId,
        currentState: 'NEW_USER',
        humanHandover: false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessageAt: new Date().toISOString(),
      };
      await storage.saveUser(user);
    }

    // 2. Fetch or create Conversation
    let conversation = await storage.getActiveConversationByUser(user.userId);
    if (!conversation) {
      conversation = {
        conversationId: user.currentConversationId || `conv_${Date.now()}`,
        userId: user.userId,
        whatsappNumber: cleanNumber,
        status: 'active',
        currentState: user.currentState || 'NEW_USER',
        currentMenu: 'Welcome',
        previousState: null,
        navigationStack: [],
        category: user.category,
        humanHandover: user.humanHandover || false,
        assignedAgentId: null,
        startedAt: new Date().toISOString(),
        lastActivityAt: new Date().toISOString(),
      };
      await storage.saveConversation(conversation);
    }

    // 3. Log incoming message
    await storage.logMessage({
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: user.userId,
      conversationId: conversation.conversationId,
      direction: 'incoming',
      messageType: 'text',
      message: text,
      whatsappMessageId,
      stateAtMessage: conversation.currentState,
      timestamp: new Date().toISOString(),
      senderName: user.name || 'Visitor',
    });

    user.lastMessageAt = new Date().toISOString();

    // 4. Handle Human Handover Mode
    if (conversation.humanHandover) {
      // Allow user to exit human handover by typing 0 or MENU
      if (text === '0' || text.toLowerCase() === 'menu' || text.toLowerCase() === 'bot') {
        conversation.humanHandover = false;
        user.humanHandover = false;
        conversation.currentState = 'MAIN_MENU';
        conversation.navigationStack = [];
        await storage.saveConversation(conversation);
        await storage.saveUser(user);

        const replyText = `🤖 You have returned to automated mode.\n\n${await this.renderMainMenu(user.name)}`;
        await this.logOutgoing(user, conversation, replyText);
        return { replyText, user, conversation };
      }

      // If in human handover, do not send bot menus. Confirm receipt for the support agent.
      const replyText = `💬 Thank you, ${user.name || 'Friend'}. Your message has been sent to your assigned support agent. We will reply shortly.\n\n(Reply 0️⃣ at any time to return to the Main Menu)`;
      await this.logOutgoing(user, conversation, replyText);
      return { replyText, user, conversation };
    }

    // 5. Global Navigation Handling: 0 (Main Menu)
    if (text === '0' && user.nameProvided && user.name) {
      conversation.previousState = conversation.currentState;
      conversation.currentState = 'MAIN_MENU';
      conversation.navigationStack = [];
      await storage.saveConversation(conversation);
      user.currentState = 'MAIN_MENU';
      await storage.saveUser(user);

      const replyText = await this.renderMainMenu(user.name);
      await this.logOutgoing(user, conversation, replyText);
      return { replyText, user, conversation };
    }

    // 6. Global Navigation Handling: 9 (Back to Previous State)
    if (text === '9' && user.nameProvided && user.name) {
      if (conversation.navigationStack.length > 0) {
        const prevState = conversation.navigationStack.pop()!;
        conversation.previousState = conversation.currentState;
        conversation.currentState = prevState;
        await storage.saveConversation(conversation);
        user.currentState = prevState;
        await storage.saveUser(user);

        const replyText = await this.renderState(conversation.currentState, user, conversation);
        await this.logOutgoing(user, conversation, replyText);
        return { replyText, user, conversation };
      } else {
        // If stack is empty, return to MAIN_MENU
        conversation.currentState = 'MAIN_MENU';
        await storage.saveConversation(conversation);
        user.currentState = 'MAIN_MENU';
        await storage.saveUser(user);

        const replyText = await this.renderMainMenu(user.name);
        await this.logOutgoing(user, conversation, replyText);
        return { replyText, user, conversation };
      }
    }

    // 7. First-time or Unregistered User Handling
    const lowerText = text.toLowerCase();
    const isGreeting = ['hi', 'hello', 'start', 'hey', 'menu', 'yo', 'good day', 'good morning', 'good afternoon', 'good evening'].includes(lowerText);

    if (!user.nameProvided || !user.name) {
      if (conversation.currentState === 'ASK_NAME') {
        // User is answering with their name
        const cleanName = text.replace(/[^\w\s\-\.']/gi, '').trim();
        const finalName = cleanName.length > 0 ? cleanName : text;

        user.name = finalName;
        user.nameProvided = true;
        user.currentState = 'MAIN_MENU';
        conversation.currentState = 'MAIN_MENU';
        conversation.navigationStack = [];

        await storage.saveUser(user);
        await storage.saveConversation(conversation);

        const replyText = `Nice to meet you, ${user.name}! 👋\n\nWelcome to Nigeria Property Ecosystem.\n\nWe connect Buyers, Renters, Property Owners, Realtors & Co-brokers, and Technicians across Nigeria.\n\nHow can we help you today?\n\n${await this.renderMainMenu(user.name)}`;
        await this.logOutgoing(user, conversation, replyText);
        return { replyText, user, conversation };
      } else {
        // Brand new user trigger
        conversation.currentState = 'ASK_NAME';
        user.currentState = 'ASK_NAME';
        await storage.saveConversation(conversation);
        await storage.saveUser(user);

        const replyText = `👋 Welcome to Nigeria Property Ecosystem!\n\nBefore we get started, what is your name? 😊`;
        await this.logOutgoing(user, conversation, replyText);
        return { replyText, user, conversation };
      }
    }

    // 8. Returning User Greeting Trigger
    if (isGreeting && (conversation.currentState === 'MAIN_MENU' || conversation.currentState === 'NEW_USER')) {
      conversation.currentState = 'MAIN_MENU';
      conversation.navigationStack = [];
      await storage.saveConversation(conversation);
      user.currentState = 'MAIN_MENU';
      await storage.saveUser(user);

      const replyText = `👋 Welcome back, ${user.name}!\n\nWhat would you like to do today?\n\n${await this.renderMainMenu(user.name)}`;
      await this.logOutgoing(user, conversation, replyText);
      return { replyText, user, conversation };
    }

    // 9. State Machine Router
    let resultReply = '';
    let createdEnquiry: SupportEnquiryRecord | undefined;
    let technicianRegistered: TechnicianRecord | undefined;

    switch (conversation.currentState) {
      case 'MAIN_MENU': {
        if (text === '1' || lowerText.includes('join') || lowerText.includes('community')) {
          this.pushNav(conversation, 'MAIN_MENU');
          conversation.currentState = 'COMMUNITY_MENU';
          resultReply = await this.renderCommunityMenu();
        } else if (text === '2' || lowerText.includes('support') || lowerText.includes('help')) {
          this.pushNav(conversation, 'MAIN_MENU');
          conversation.currentState = 'CUSTOMER_SUPPORT_MENU';
          resultReply = await this.renderCustomerSupportMenu(user.name);
        } else if (text === '3' || lowerText.includes('about')) {
          this.pushNav(conversation, 'MAIN_MENU');
          conversation.currentState = 'ABOUT_US';
          resultReply = await this.renderAboutUs();
        } else {
          resultReply = this.renderInvalidInput(user.name);
        }
        break;
      }

      case 'COMMUNITY_MENU': {
        if (text === '1' || lowerText.includes('buyer') || lowerText.includes('renter')) {
          this.pushNav(conversation, 'COMMUNITY_MENU');
          conversation.currentState = 'BUYER_RENTER';
          user.category = 'buyer_renter';
          resultReply = await this.renderBuyerRenter(user.name);
        } else if (text === '2' || lowerText.includes('realtor') || lowerText.includes('broker')) {
          this.pushNav(conversation, 'COMMUNITY_MENU');
          conversation.currentState = 'REALTOR_COBROKER';
          user.category = 'realtor_cobroker';
          resultReply = await this.renderRealtorCobroker(user.name);
        } else if (text === '3' || lowerText.includes('tech') || lowerText.includes('artisan')) {
          this.pushNav(conversation, 'COMMUNITY_MENU');
          conversation.currentState = 'TECHNICIAN';
          user.category = 'technician';
          resultReply = await this.renderTechnician(user.name);
        } else if (text === '4' || lowerText.includes('owner') || lowerText.includes('landlord')) {
          this.pushNav(conversation, 'COMMUNITY_MENU');
          conversation.currentState = 'PROPERTY_OWNER';
          user.category = 'property_owner';
          resultReply = await this.renderPropertyOwner(user.name);
        } else {
          resultReply = this.renderInvalidInput(user.name);
        }
        break;
      }

      case 'BUYER_RENTER':
      case 'REALTOR_COBROKER':
      case 'PROPERTY_OWNER':
      case 'ABOUT_US': {
        // Any unrecognized text in terminal/information views reminds them of 9 and 0
        resultReply = `To continue from here, ${user.name}:\n\n🔙 Reply 9️⃣ to go back\n🏠 Reply 0️⃣ for Main Menu`;
        break;
      }

      case 'TECHNICIAN': {
        if (text === '1' || lowerText.includes('register') || lowerText.includes('join')) {
          this.pushNav(conversation, 'TECHNICIAN');
          conversation.currentState = 'TECHNICIAN_REGISTER';
          resultReply = `📝 Quick Technician Directory Registration:\n\nPlease reply with your details in this format:\n\nBusiness Name: [Your Business]\nService: [e.g. Plumbing / Electrical / AC Repair]\nLocation: [City / State, e.g. Ibadan]\nAreas: [e.g. Bodija, Akobo, Jericho]\nContact: [Phone Number]`;
        } else {
          resultReply = `To continue from here, ${user.name}:\n\n🔙 Reply 9️⃣ to go back\n🏠 Reply 0️⃣ for Main Menu`;
        }
        break;
      }

      case 'TECHNICIAN_REGISTER': {
        // Parse technician information
        const techRecord = this.parseTechnicianInput(user.userId, text, user.whatsappNumber);
        if (techRecord) {
          technicianRegistered = await storage.createTechnician(techRecord);
          conversation.currentState = 'MAIN_MENU';
          conversation.navigationStack = [];
          resultReply = `🎉 Fantastic! Your service "${techRecord.businessName}" (${techRecord.service} in ${techRecord.location}) has been submitted to the Nigeria Property Ecosystem Directory.\n\nOur team will verify your listing for visibility across our network of landlords, buyers, and realtors!\n\n${await this.renderMainMenu(user.name)}`;
        } else {
          resultReply = `Thank you! Please make sure to include at least your Business Name, Service, and Location.\n\nExample:\nBusiness Name: Ade Plumbing Services\nService: Plumbing\nLocation: Ibadan\n\n🔙 Reply 9️⃣ to go back\n🏠 Reply 0️⃣ for Main Menu`;
        }
        break;
      }

      case 'CUSTOMER_SUPPORT_MENU': {
        let enquiryType: SupportEnquiryType | null = null;
        let nextState: ConversationState | null = null;
        let promptMsg = '';

        if (text === '1' || lowerText.includes('search') || lowerText.includes('house')) {
          enquiryType = 'property_search';
          nextState = 'PROPERTY_SEARCH_SUPPORT';
          promptMsg = `🔎 Property Search Assistance\n\nPlease describe what kind of property you are looking for (e.g. 2-bedroom flat in Ibadan, budget, preferred area):`;
        } else if (text === '2' || lowerText.includes('owner') || lowerText.includes('landlord')) {
          enquiryType = 'property_owner_assistance';
          nextState = 'PROPERTY_OWNER_SUPPORT';
          promptMsg = `🏢 Property Owner / Landlord Assistance\n\nPlease describe your property and how we can assist (e.g. listing for rent/sale, valuation, tenant management):`;
        } else if (text === '3' || lowerText.includes('realtor') || lowerText.includes('co-broker')) {
          enquiryType = 'realtor_cobroker_assistance';
          nextState = 'REALTOR_SUPPORT';
          promptMsg = `🤝 Realtor & Co-broker Support\n\nPlease tell us about your deal, client requirement, or co-broking collaboration:`;
        } else if (text === '4' || lowerText.includes('technician') || lowerText.includes('artisan')) {
          enquiryType = 'technician_assistance';
          nextState = 'TECHNICIAN_SUPPORT';
          promptMsg = `👨‍🔧 Technician & Artisan Support\n\nPlease describe the service request or issue:`;
        } else if (text === '5' || lowerText.includes('general')) {
          enquiryType = 'general_enquiry';
          nextState = 'GENERAL_SUPPORT';
          promptMsg = `💬 General Enquiry\n\nPlease type your question or enquiry for our support desk:`;
        } else {
          resultReply = this.renderInvalidInput(user.name);
        }

        if (nextState) {
          this.pushNav(conversation, 'CUSTOMER_SUPPORT_MENU');
          conversation.currentState = nextState;
          resultReply = `${promptMsg}\n\n🔙 Reply 9️⃣ to go back\n🏠 Reply 0️⃣ for Main Menu`;
        }
        break;
      }

      case 'PROPERTY_SEARCH_SUPPORT':
      case 'PROPERTY_OWNER_SUPPORT':
      case 'REALTOR_SUPPORT':
      case 'TECHNICIAN_SUPPORT':
      case 'GENERAL_SUPPORT': {
        // Collect support details and create formal ticket & handover
        const enquiryTypeMap: Record<ConversationState, SupportEnquiryType> = {
          PROPERTY_SEARCH_SUPPORT: 'property_search',
          PROPERTY_OWNER_SUPPORT: 'property_owner_assistance',
          REALTOR_SUPPORT: 'realtor_cobroker_assistance',
          TECHNICIAN_SUPPORT: 'technician_assistance',
          GENERAL_SUPPORT: 'general_enquiry',
          NEW_USER: 'general_enquiry',
          ASK_NAME: 'general_enquiry',
          MAIN_MENU: 'general_enquiry',
          COMMUNITY_MENU: 'general_enquiry',
          BUYER_RENTER: 'general_enquiry',
          REALTOR_COBROKER: 'general_enquiry',
          TECHNICIAN: 'general_enquiry',
          PROPERTY_OWNER: 'general_enquiry',
          CUSTOMER_SUPPORT_MENU: 'general_enquiry',
          ABOUT_US: 'general_enquiry',
          HUMAN_SUPPORT: 'general_enquiry',
          TECHNICIAN_REGISTER: 'general_enquiry',
        };

        const enqType = enquiryTypeMap[conversation.currentState] || 'general_enquiry';
        const enquiryId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;

        createdEnquiry = {
          enquiryId,
          userId: user.userId,
          conversationId: conversation.conversationId,
          name: user.name,
          whatsappNumber: user.whatsappNumber,
          category: user.category,
          enquiryType: enqType,
          message: text,
          status: 'pending',
          assignedAgentId: null,
          humanHandover: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        await storage.createSupportEnquiry(createdEnquiry);

        // Turn on human handover
        conversation.humanHandover = true;
        user.humanHandover = true;
        conversation.currentState = 'HUMAN_SUPPORT';

        resultReply = `✅ Thank you, ${user.name}! Your enquiry has been received (Ticket ID: #${enquiryId}).\n\n📌 Request Summary: "${text.substring(0, 120)}${text.length > 120 ? '...' : ''}"\n\nA human support specialist from the Nigeria Property Ecosystem team has been alerted and will join this chat shortly.\n\n💬 You can continue typing more details anytime.\n🏠 Reply 0️⃣ to return to Main Menu.`;
        break;
      }

      default: {
        conversation.currentState = 'MAIN_MENU';
        resultReply = await this.renderMainMenu(user.name);
        break;
      }
    }

    // Save updated states
    user.currentState = conversation.currentState;
    await storage.saveUser(user);
    await storage.saveConversation(conversation);

    await this.logOutgoing(user, conversation, resultReply);

    return {
      replyText: resultReply,
      user,
      conversation,
      createdEnquiry,
      technicianRegistered,
    };
  }

  // --- Renderers ---

  public async renderMainMenu(name: string): Promise<string> {
    return `🏠 Main Menu

1️⃣ Join Our Community
2️⃣ Customer Support
3️⃣ About Us

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderCommunityMenu(): Promise<string> {
    return `🤝 Join Our Community

Please select your category:

1️⃣ Buyer / Renter
2️⃣ Realtor / Co-broker
3️⃣ Technician
4️⃣ Property Owner

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderBuyerRenter(name: string): Promise<string> {
    const qaGroup = (await storage.getGroup('buyer_renter_qa'))?.joinUrl || 'https://chat.whatsapp.com/buyer-renter-qa';
    const hunterGroup = (await storage.getGroup('house_hunter'))?.joinUrl || 'https://chat.whatsapp.com/house-hunter';

    return `🏠 Welcome, ${name}!

To get the full benefit of the Nigeria Property Ecosystem, we recommend that you join BOTH of our Buyer/Renter communities.

GROUP 1:
Buyer & Renter Q&A

Purpose:
A community for property questions, discussions, advice and guidance.
👉 ${qaGroup}

GROUP 2:
House Hunter Group

Purpose:
A community for people actively searching for houses and property opportunities.
👉 ${hunterGroup}

✅ Please join BOTH groups.

🎉 You’re all set, ${name}!

Join both groups to stay connected and access discussions and property opportunities within the ecosystem.

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderRealtorCobroker(name: string): Promise<string> {
    const group = (await storage.getGroup('realtor_cobroking'))?.joinUrl || 'https://chat.whatsapp.com/realtor-cobroker';

    return `🤝 Realtor & Co-broking Network

Welcome, ${name}!

This community is for realtors, agents and co-brokers to:

- Connect
- Collaborate
- Share opportunities
- Build professional relationships

👉 Join Realtor Group: ${group}

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderTechnician(name: string): Promise<string> {
    const group = (await storage.getGroup('technician'))?.joinUrl || 'https://chat.whatsapp.com/technician-network';

    return `👨‍🔧 Technician Network

Welcome, ${name}!

This community is for property-related technicians and service providers.

Examples:

🔧 Plumbers
⚡ Electricians
❄️ AC Technicians
🎨 Painters
🧱 Builders & Artisans
🪚 Carpenters
🔩 Other Property Service Providers

The goal is to help technicians:

- Showcase their services
- Gain visibility
- Connect with property owners
- Connect with agents
- Connect with people who need their services

👉 Join Technician Group: ${group}

━━━━━━━━━━━━━━━━━━━━
💡 TECHNICIAN ONBOARDING FORMAT:
After joining, you can introduce your business using this standard format:

Business Name:
Ade Plumbing Services

Service:
Plumbing & Pipe Repairs

Location:
Ibadan

Areas Covered:
Bodija, Akobo, Jericho & surrounding areas

Services:
Plumbing installation, repairs, leakage detection and maintenance

Contact:
080XXXXXXXX

📌 Reply 1️⃣ or REGISTER to add your business to our directory now!

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderPropertyOwner(name: string): Promise<string> {
    const config = await storage.getConfig();

    return `🏢 Property Owner Assistance

Welcome, ${name}!

If you are a property owner or landlord and need assistance with your property, please contact the official Property Owner support line.

Phone:
${config.supportPhone}

Possible enquiries include:

- Property listing
- Property for rent
- Property for sale
- Property management enquiries
- Connecting with agents/co-brokers
- Other property-related assistance

The enquiry should be routed to the appropriate human/CRM support process.

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderCustomerSupportMenu(name: string): Promise<string> {
    return `💬 Customer Support

How can we help you, ${name}?

1️⃣ Property Search
2️⃣ Property Owner Assistance
3️⃣ Realtor / Co-broker Assistance
4️⃣ Technician Assistance
5️⃣ General Enquiry

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public async renderAboutUs(): Promise<string> {
    const config = await storage.getConfig();

    return `ℹ️ About Nigeria Property Ecosystem

Nigeria Property Ecosystem is the ecosystem and community layer of Propsphere.

It connects:

🏠 Buyers & Renters
🏢 Property Owners
🤝 Realtors & Co-brokers
👨‍🔧 Technicians

Goal:

Create a connected property ecosystem where people can:

- Discover opportunities
- Connect with the right people
- Access property-related services

Contact & Channels:

Email:
${config.social.email}

WhatsApp Channel:
${config.social.whatsappChannel}

TikTok:
${config.social.tiktok}

Facebook:
${config.social.facebook}

X:
${config.social.x}

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  public renderInvalidInput(name: string): string {
    return `Sorry, ${name}, I didn’t understand that. 🙂

Please select one of the available options.

🔙 Reply 9️⃣ to go back
🏠 Reply 0️⃣ for Main Menu`;
  }

  private async renderState(
    state: ConversationState,
    user: UserRecord,
    conversation: ConversationRecord
  ): Promise<string> {
    switch (state) {
      case 'MAIN_MENU':
        return this.renderMainMenu(user.name);
      case 'COMMUNITY_MENU':
        return this.renderCommunityMenu();
      case 'BUYER_RENTER':
        return this.renderBuyerRenter(user.name);
      case 'REALTOR_COBROKER':
        return this.renderRealtorCobroker(user.name);
      case 'TECHNICIAN':
        return this.renderTechnician(user.name);
      case 'PROPERTY_OWNER':
        return this.renderPropertyOwner(user.name);
      case 'CUSTOMER_SUPPORT_MENU':
        return this.renderCustomerSupportMenu(user.name);
      case 'ABOUT_US':
        return this.renderAboutUs();
      default:
        return this.renderMainMenu(user.name);
    }
  }

  private pushNav(conversation: ConversationRecord, currentState: ConversationState) {
    if (!conversation.navigationStack) {
      conversation.navigationStack = [];
    }
    // Prevent duplicate adjacent states
    if (conversation.navigationStack[conversation.navigationStack.length - 1] !== currentState) {
      conversation.navigationStack.push(currentState);
    }
  }

  private parseTechnicianInput(userId: string, text: string, whatsappNumber: string): TechnicianRecord | null {
    const lines = text.split('\n');
    let businessName = '';
    let service = '';
    let location = 'Nigeria';
    const areasCovered: string[] = [];
    const services: string[] = [];
    let contact = whatsappNumber;

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (lower.includes('business') || lower.includes('name:')) {
        businessName = line.split(':')[1]?.trim() || line.trim();
      } else if (lower.includes('service:') || lower.includes('specialty:')) {
        service = line.split(':')[1]?.trim() || line.trim();
      } else if (lower.includes('location:') || lower.includes('city:')) {
        location = line.split(':')[1]?.trim() || line.trim();
      } else if (lower.includes('areas') || lower.includes('covered:')) {
        const areaStr = line.split(':')[1]?.trim() || '';
        areasCovered.push(...areaStr.split(',').map((a) => a.trim()).filter(Boolean));
      } else if (lower.includes('contact:') || lower.includes('phone:')) {
        contact = line.split(':')[1]?.trim() || contact;
      }
    }

    if (!businessName) {
      // Fallback: take first non-empty line
      businessName = lines[0] || 'Technician Service';
    }
    if (!service) {
      service = lines[1] || 'General Maintenance & Repairs';
    }

    return {
      technicianId: `tech_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      businessName,
      service,
      location,
      areasCovered: areasCovered.length > 0 ? areasCovered : [location],
      services: services.length > 0 ? services : [service],
      contact,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  private async logOutgoing(user: UserRecord, conversation: ConversationRecord, message: string) {
    await storage.logMessage({
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: user.userId,
      conversationId: conversation.conversationId,
      direction: 'outgoing',
      messageType: 'text',
      message,
      stateAtMessage: conversation.currentState,
      timestamp: new Date().toISOString(),
      senderName: 'Nigeria Property Bot',
    });
  }
}

export const conversationEngine = new ConversationEngine();
