import type { Conversation } from '@/types/conversation';
import type { ThreadItem } from '@/types/message';

type SSEEventType = 'ConversationUpdated' | 'NewMessage' | 'AgentAssigned' | 'ping';

interface SSEPayload {
  type: SSEEventType;
  payload?: Conversation | ThreadItem;
}

function formatSSE(eventType: SSEEventType, data: SSEPayload): string {
  return `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
}

// Rotating mock scenarios
const MOCK_SCENARIOS: Array<() => string> = [
  // Scenario 1: new message from a waiting conversation
  () => {
    const item: ThreadItem = {
      itemType: 'message',
      id: `msg-rt-${Date.now()}`,
      conversationId: 'conv-001',
      senderType: 'customer',
      senderId: 'cust-001',
      senderName: 'Nattapong Wichitwong',
      content: 'ยังไม่ได้รับการตอบกลับเลยครับ รบกวนด้วยนะครับ',
      sentAt: new Date().toISOString(),
      isRead: false,
    };
    const payload: SSEPayload = { type: 'NewMessage', payload: item };
    return formatSSE('NewMessage', payload);
  },

  // Scenario 2: conversation status updated (unread count bumped)
  () => {
    const conv: Conversation = {
      id: 'conv-010',
      channel: 'LINE',
      customerId: 'cust-010',
      customerDisplayName: 'Duangjai Phutthakham',
      customerAvatarUrl: null,
      channelHandle: '@duangjai_p',
      status: 'waiting',
      assignedAgentId: null,
      lastMessagePreview: 'ยังไม่ได้รับสินค้าเลยค่ะ มีปัญหาอะไรหรือเปล่า?',
      lastActivityAt: new Date().toISOString(),
      unreadCount: 5,
      tags: ['urgent', 'shipping'],
      businessUnitId: 'bu-001',
    };
    const payload: SSEPayload = { type: 'ConversationUpdated', payload: conv };
    return formatSSE('ConversationUpdated', payload);
  },

  // Scenario 3: agent assigned to a waiting conversation
  () => {
    const conv: Conversation = {
      id: 'conv-002',
      channel: 'INSTAGRAM',
      customerId: 'cust-002',
      customerDisplayName: 'Supaporn Thanakit',
      customerAvatarUrl: null,
      channelHandle: '@supaporn.ig',
      status: 'ongoing',
      assignedAgentId: 'agent-001',
      lastMessagePreview: 'Hi, I want to return an item I purchased last week.',
      lastActivityAt: new Date().toISOString(),
      unreadCount: 0,
      tags: ['return', 'refund'],
      businessUnitId: 'bu-001',
    };
    const payload: SSEPayload = { type: 'AgentAssigned', payload: conv };
    return formatSSE('AgentAssigned', payload);
  },

  // Scenario 4: new inbound message on an ongoing conversation
  () => {
    const item: ThreadItem = {
      itemType: 'message',
      id: `msg-rt-${Date.now()}`,
      conversationId: 'conv-004',
      senderType: 'customer',
      senderId: 'cust-004',
      senderName: 'Malee Srisook',
      content: 'ตรวจสอบแล้วค่ะ ยังไม่เห็นการอัปเดต',
      sentAt: new Date().toISOString(),
      isRead: false,
    };
    const payload: SSEPayload = { type: 'NewMessage', payload: item };
    return formatSSE('NewMessage', payload);
  },
];

export async function GET(): Promise<Response> {
  let scenarioIndex = 0;
  let eventIntervalId: ReturnType<typeof setInterval> | null = null;
  let pingIntervalId: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const enqueue = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // controller may already be closed
        }
      };

      // Emit a mock event every 4 seconds, rotating through scenarios
      eventIntervalId = setInterval(() => {
        const scenario = MOCK_SCENARIOS[scenarioIndex % MOCK_SCENARIOS.length];
        scenarioIndex += 1;
        enqueue(scenario());
      }, 4000);

      // Heartbeat ping every 15 seconds
      pingIntervalId = setInterval(() => {
        const payload: SSEPayload = { type: 'ping' };
        enqueue(formatSSE('ping', payload));
      }, 15000);
    },

    cancel() {
      if (eventIntervalId !== null) clearInterval(eventIntervalId);
      if (pingIntervalId !== null) clearInterval(pingIntervalId);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
