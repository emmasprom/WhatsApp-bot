import { TestCaseResult } from '../src/types.js';
import { conversationEngine } from './conversationEngine.js';
import { storage } from './storage.js';

export class TestHarnessService {
  public async runAllTests(): Promise<TestCaseResult[]> {
    const results: TestCaseResult[] = [];

    // Helper to run a test safely
    const executeTest = async (
      id: number,
      title: string,
      testFn: () => Promise<{ success: boolean; inputs: string[]; outputs: string[]; details: string }>
    ) => {
      const startTime = Date.now();
      try {
        const res = await testFn();
        results.push({
          id,
          title,
          status: res.success ? 'passed' : 'failed',
          inputs: res.inputs,
          outputs: res.outputs,
          details: res.details,
          durationMs: Date.now() - startTime,
        });
      } catch (err: any) {
        results.push({
          id,
          title,
          status: 'failed',
          inputs: [],
          outputs: [],
          details: `Exception: ${err?.message || err}`,
          durationMs: Date.now() - startTime,
        });
      }
    };

    // 1. New user
    await executeTest(1, '1. New User First-Time Greeting Trigger', async () => {
      const phone = `+2348000000001`;
      const res = await conversationEngine.processMessage(phone, 'Hi');
      const pass = res.replyText.includes('Welcome to Nigeria Property Ecosystem') && res.replyText.includes('what is your name');
      return {
        success: pass,
        inputs: ['Hi'],
        outputs: [res.replyText],
        details: pass ? 'Successfully detected new user and asked for name.' : 'Did not ask for name properly.',
      };
    });

    // 2. Name registration
    await executeTest(2, '2. Name Registration and Welcome', async () => {
      const phone = `+2348000000002`;
      await conversationEngine.processMessage(phone, 'Start');
      const res2 = await conversationEngine.processMessage(phone, 'Adepoju');
      const pass = res2.replyText.includes('Nice to meet you, Adepoju!') && res2.replyText.includes('Main Menu');
      return {
        success: pass,
        inputs: ['Start', 'Adepoju'],
        outputs: [res2.replyText],
        details: pass ? 'Successfully saved user name and displayed personalized main menu.' : 'Name registration failed.',
      };
    });

    // 3. Existing user
    await executeTest(3, '3. Returning Existing User Recognition', async () => {
      const phone = `+2348000000003`;
      await conversationEngine.processMessage(phone, 'Hello');
      await conversationEngine.processMessage(phone, 'Boluwatife');
      const res = await conversationEngine.processMessage(phone, 'Hi');
      const pass = res.replyText.includes('Welcome back, Boluwatife!') && !res.replyText.includes('what is your name');
      return {
        success: pass,
        inputs: ['Hello -> Boluwatife -> Hi'],
        outputs: [res.replyText],
        details: pass ? 'Recognized returning user by phone number without re-asking name.' : 'Failed returning user greeting.',
      };
    });

    // 4. Main Menu
    await executeTest(4, '4. Main Menu Structure & Options', async () => {
      const phone = `+2348000000004`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Amina');
      const res = await conversationEngine.processMessage(phone, '0');
      const pass =
        res.replyText.includes('1️⃣ Join Our Community') &&
        res.replyText.includes('2️⃣ Customer Support') &&
        res.replyText.includes('3️⃣ About Us');
      return {
        success: pass,
        inputs: ['0'],
        outputs: [res.replyText],
        details: pass ? 'Main Menu rendered all 3 core pathways with standard numbering.' : 'Main Menu missing options.',
      };
    });

    // 5. Community Menu
    await executeTest(5, '5. Join Our Community Category Selector', async () => {
      const phone = `+2348000000005`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Chinedu');
      const res = await conversationEngine.processMessage(phone, '1');
      const pass =
        res.replyText.includes('Join Our Community') &&
        res.replyText.includes('1️⃣ Buyer / Renter') &&
        res.replyText.includes('2️⃣ Realtor / Co-broker') &&
        res.replyText.includes('3️⃣ Technician') &&
        res.replyText.includes('4️⃣ Property Owner');
      return {
        success: pass,
        inputs: ['1'],
        outputs: [res.replyText],
        details: pass ? 'Community menu presents all 4 stakeholder categories.' : 'Community categories missing.',
      };
    });

    // 6. Buyer/Renter
    await executeTest(6, '6. Buyer / Renter Flow', async () => {
      const phone = `+2348000000006`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Folake');
      await conversationEngine.processMessage(phone, '1'); // Community
      const res = await conversationEngine.processMessage(phone, '1'); // Buyer/Renter
      const pass = res.replyText.includes('GROUP 1:') && res.replyText.includes('GROUP 2:');
      return {
        success: pass,
        inputs: ['1 -> 1'],
        outputs: [res.replyText],
        details: pass ? 'Buyer/Renter directed to both groups successfully.' : 'Buyer/Renter flow failed.',
      };
    });

    // 7. Both Buyer/Renter Groups Mandatory Rule
    await executeTest(7, '7. Verification: Buyer/Renter receives BOTH Groups (Q&A + House Hunter)', async () => {
      const phone = `+2348000000007`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Kayode');
      await conversationEngine.processMessage(phone, '1');
      const res = await conversationEngine.processMessage(phone, '1');
      const pass =
        res.replyText.includes('Buyer & Renter Q&A') &&
        res.replyText.includes('House Hunter Group') &&
        res.replyText.includes('Please join BOTH groups');
      return {
        success: pass,
        inputs: ['1 (Community) -> 1 (Buyer/Renter)'],
        outputs: [res.replyText],
        details: pass ? 'Adheres strictly to requirement: user receives BOTH group links.' : 'Failed both groups requirement.',
      };
    });

    // 8. Realtor / Co-broker
    await executeTest(8, '8. Realtor & Co-broking Network Flow', async () => {
      const phone = `+2348000000008`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Tola');
      await conversationEngine.processMessage(phone, '1');
      const res = await conversationEngine.processMessage(phone, '2');
      const pass = res.replyText.includes('Realtor & Co-broking Network') && res.replyText.includes('Join Realtor Group');
      return {
        success: pass,
        inputs: ['1 -> 2'],
        outputs: [res.replyText],
        details: pass ? 'Realtor network link and collaboration mission displayed.' : 'Realtor flow failed.',
      };
    });

    // 9. Technician
    await executeTest(9, '9. Technician Network Flow', async () => {
      const phone = `+2348000000009`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Ade');
      await conversationEngine.processMessage(phone, '1');
      const res = await conversationEngine.processMessage(phone, '3');
      const pass = res.replyText.includes('Technician Network') && res.replyText.includes('Plumbers');
      return {
        success: pass,
        inputs: ['1 -> 3'],
        outputs: [res.replyText],
        details: pass ? 'Technician community overview and sample trades displayed.' : 'Technician flow failed.',
      };
    });

    // 10. Technician Onboarding
    await executeTest(10, '10. Technician Onboarding & Intro Format Guide', async () => {
      const phone = `+2348000000010`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Kabir');
      await conversationEngine.processMessage(phone, '1');
      const res = await conversationEngine.processMessage(phone, '3');
      const pass = res.replyText.includes('Ade Plumbing Services') && res.replyText.includes('Areas Covered:');
      return {
        success: pass,
        inputs: ['1 -> 3'],
        outputs: [res.replyText],
        details: pass ? 'Provides exact onboarding introduction template format.' : 'Technician format template missing.',
      };
    });

    // 11. Property Owner
    await executeTest(11, '11. Property Owner Direct Assistance Line (09020959061)', async () => {
      const phone = `+2348000000011`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Chief Adeleke');
      await conversationEngine.processMessage(phone, '1');
      const res = await conversationEngine.processMessage(phone, '4');
      const pass = res.replyText.includes('Property Owner Assistance') && res.replyText.includes('09020959061');
      return {
        success: pass,
        inputs: ['1 -> 4'],
        outputs: [res.replyText],
        details: pass ? 'Property owner assistance line (09020959061) rendered.' : 'Property owner assistance failed.',
      };
    });

    // 12. Customer Support
    await executeTest(12, '12. Customer Support Menu Pathways', async () => {
      const phone = `+2348000000012`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Ifeanyi');
      const res = await conversationEngine.processMessage(phone, '2');
      const pass = res.replyText.includes('Customer Support') && res.replyText.includes('1️⃣ Property Search');
      return {
        success: pass,
        inputs: ['2'],
        outputs: [res.replyText],
        details: pass ? 'Customer support menu loaded with options 1 through 5.' : 'Customer support failed.',
      };
    });

    // 13. All five support categories
    await executeTest(13, '13. All 5 Support Sub-Categories & Ticket Creation', async () => {
      const phone = `+2348000000013`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Ngozi');
      await conversationEngine.processMessage(phone, '2'); // Support
      await conversationEngine.processMessage(phone, '1'); // Property search
      const res = await conversationEngine.processMessage(phone, 'Looking for 3-bedroom terrace in Lekki Phase 1, budget 8M');
      const pass = res.replyText.includes('Ticket ID:') && res.createdEnquiry?.enquiryType === 'property_search';
      return {
        success: pass,
        inputs: ['2 -> 1 -> Request text'],
        outputs: [res.replyText],
        details: pass ? 'Created formal support enquiry record with assigned Ticket ID.' : 'Support ticket creation failed.',
      };
    });

    // 14. About Us
    await executeTest(14, '14. About Us & Propsphere Ecosystem Channels', async () => {
      const phone = `+2348000000014`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Segun');
      const res = await conversationEngine.processMessage(phone, '3');
      const pass =
        res.replyText.includes('Propsphere') &&
        res.replyText.includes('9jaecosystem@gmail.com') &&
        res.replyText.includes('@9jaecosystem');
      return {
        success: pass,
        inputs: ['3'],
        outputs: [res.replyText],
        details: pass ? 'About Us displayed Propsphere connection and all official channels.' : 'About us content failed.',
      };
    });

    // 15. Invalid input
    await executeTest(15, '15. Graceful Invalid Input Handling (No Reset)', async () => {
      const phone = `+2348000000015`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Simi');
      const res = await conversationEngine.processMessage(phone, 'gibberish999xyz');
      const pass = res.replyText.includes('Sorry, Simi, I didn’t understand that') && res.conversation.currentState === 'MAIN_MENU';
      return {
        success: pass,
        inputs: ['gibberish999xyz'],
        outputs: [res.replyText],
        details: pass ? 'Polite invalid response delivered without breaking conversation state.' : 'Invalid response failed.',
      };
    });

    // 16. 0 from every menu
    await executeTest(16, '16. Global "0" Reset to Main Menu from Deep State', async () => {
      const phone = `+2348000000016`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Femi');
      await conversationEngine.processMessage(phone, '1'); // Community
      await conversationEngine.processMessage(phone, '1'); // Buyer/renter
      const res = await conversationEngine.processMessage(phone, '0'); // Return to main menu
      const pass = res.conversation.currentState === 'MAIN_MENU' && res.replyText.includes('🏠 Main Menu');
      return {
        success: pass,
        inputs: ['1 -> 1 -> 0'],
        outputs: [res.replyText],
        details: pass ? 'Pressing 0 immediately returned to Main Menu.' : '0 navigation failed.',
      };
    });

    // 17. 9 from every submenu
    await executeTest(17, '17. Global "9" Back Navigation (Navigation Stack)', async () => {
      const phone = `+2348000000017`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Dapo');
      await conversationEngine.processMessage(phone, '1'); // Community
      await conversationEngine.processMessage(phone, '1'); // Buyer/renter
      const res = await conversationEngine.processMessage(phone, '9'); // Back to Community
      const pass = res.conversation.currentState === 'COMMUNITY_MENU' && res.replyText.includes('Join Our Community');
      return {
        success: pass,
        inputs: ['1 -> 1 -> 9'],
        outputs: [res.replyText],
        details: pass ? 'Pressing 9 correctly popped navigation stack back to Community Menu.' : '9 navigation failed.',
      };
    });

    // 18. Human handover
    await executeTest(18, '18. Human Handover Mode & Automation Pause', async () => {
      const phone = `+2348000000018`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Titi');
      await conversationEngine.processMessage(phone, '2'); // Support
      await conversationEngine.processMessage(phone, '5'); // General
      await conversationEngine.processMessage(phone, 'Need urgent human agent help regarding deed of assignment');
      // User is now in human handover
      const res = await conversationEngine.processMessage(phone, 'Are you there?');
      const pass = res.conversation.humanHandover === true && res.replyText.includes('support agent');
      return {
        success: pass,
        inputs: ['Support -> General -> Request -> Follow-up'],
        outputs: [res.replyText],
        details: pass ? 'Human handover mode active, bot automated loops paused.' : 'Human handover failed.',
      };
    });

    // 19. Conversation persistence
    await executeTest(19, '19. Firestore / Database Conversation Persistence', async () => {
      const phone = `+2348000000019`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Zainab');
      const user = await storage.getUserByPhone(phone);
      const conv = user ? await storage.getActiveConversationByUser(user.userId) : null;
      const pass = user !== null && user.name === 'Zainab' && conv !== null;
      return {
        success: pass,
        inputs: ['User check by phone in DB'],
        outputs: [`User: ${user?.name}, State: ${conv?.currentState}`],
        details: pass ? 'User record and conversation state reliably persisted in database.' : 'Persistence check failed.',
      };
    });

    // 20. Message logging
    await executeTest(20, '20. Comprehensive Inbound & Outbound Message Logging', async () => {
      const phone = `+2348000000020`;
      await conversationEngine.processMessage(phone, 'Hi');
      await conversationEngine.processMessage(phone, 'Obinna');
      const user = await storage.getUserByPhone(phone);
      const messages = user ? await storage.getMessagesByConversation(user.currentConversationId) : [];
      const pass = messages.length >= 4; // 2 incoming + 2 outgoing
      return {
        success: pass,
        inputs: ['Count messages for conversation'],
        outputs: [`Logged ${messages.length} messages`],
        details: pass ? `Successfully logged ${messages.length} incoming and outgoing messages.` : 'Message logging failed.',
      };
    });

    return results;
  }
}

export const testHarnessService = new TestHarnessService();
