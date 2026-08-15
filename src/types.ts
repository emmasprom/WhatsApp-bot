export type UserCategory =
  | 'buyer_renter'
  | 'realtor_cobroker'
  | 'technician'
  | 'property_owner'
  | 'unknown';

export type ConversationState =
  | 'NEW_USER'
  | 'ASK_NAME'
  | 'MAIN_MENU'
  | 'COMMUNITY_MENU'
  | 'BUYER_RENTER'
  | 'REALTOR_COBROKER'
  | 'TECHNICIAN'
  | 'PROPERTY_OWNER'
  | 'CUSTOMER_SUPPORT_MENU'
  | 'PROPERTY_SEARCH_SUPPORT'
  | 'PROPERTY_OWNER_SUPPORT'
  | 'REALTOR_SUPPORT'
  | 'TECHNICIAN_SUPPORT'
  | 'GENERAL_SUPPORT'
  | 'ABOUT_US'
  | 'HUMAN_SUPPORT'
  | 'TECHNICIAN_REGISTER';

export type SupportEnquiryType =
  | 'property_search'
  | 'property_owner_assistance'
  | 'realtor_cobroker_assistance'
  | 'technician_assistance'
  | 'general_enquiry';

export type SupportEnquiryStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed';

export interface UserRecord {
  userId: string;
  whatsappNumber: string;
  name: string;
  nameProvided: boolean;
  category: UserCategory;
  currentConversationId: string;
  currentState: ConversationState;
  humanHandover: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
}

export interface ConversationRecord {
  conversationId: string;
  userId: string;
  whatsappNumber: string;
  status: 'active' | 'closed' | 'handover';
  currentState: ConversationState;
  currentMenu: string;
  previousState: ConversationState | null;
  navigationStack: ConversationState[];
  category: UserCategory;
  humanHandover: boolean;
  assignedAgentId: string | null;
  startedAt: string;
  lastActivityAt: string;
  endedAt?: string | null;
}

export interface MessageRecord {
  messageId: string;
  userId: string;
  conversationId: string;
  direction: 'incoming' | 'outgoing';
  messageType: 'text' | 'interactive' | 'template' | 'agent_reply' | 'system';
  message: string;
  whatsappMessageId?: string;
  stateAtMessage: ConversationState;
  timestamp: string;
  senderName?: string;
}

export interface SupportEnquiryRecord {
  enquiryId: string;
  userId: string;
  conversationId: string;
  name: string;
  whatsappNumber: string;
  category: UserCategory;
  enquiryType: SupportEnquiryType;
  message: string;
  status: SupportEnquiryStatus;
  assignedAgentId: string | null;
  assignedAgentName?: string | null;
  humanHandover: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  notes?: string;
}

export interface TechnicianRecord {
  technicianId: string;
  userId?: string;
  businessName: string;
  service: string;
  location: string;
  areasCovered: string[];
  services: string[];
  contact: string;
  status: 'active' | 'pending' | 'verified';
  createdAt: string;
  updatedAt: string;
}

export interface SupportAgentRecord {
  agentId: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'support_agent' | 'manager';
  active: boolean;
  createdAt: string;
}

export interface CommunityGroupRecord {
  groupId: string;
  name: string;
  category: string;
  type: string;
  description: string;
  joinUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationConfigRecord {
  botName: string;
  supportPhone: string;
  supportEmail: string;
  defaultState: ConversationState;
  social: {
    whatsappChannel: string;
    tiktok: string;
    facebook: string;
    x: string;
    email: string;
  };
  webhookVerifyToken: string;
  whatsappPhoneNumberId?: string;
}

export interface ProcessMessageResult {
  replyText: string;
  user: UserRecord;
  conversation: ConversationRecord;
  createdEnquiry?: SupportEnquiryRecord;
  technicianRegistered?: TechnicianRecord;
}

export interface TestCaseResult {
  id: number;
  title: string;
  status: 'passed' | 'failed' | 'running' | 'pending';
  inputs: string[];
  outputs: string[];
  details: string;
  durationMs?: number;
}
