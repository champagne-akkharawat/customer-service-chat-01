import { NextRequest, NextResponse } from 'next/server';
import type { ThreadItem } from '@/types/message';

// ---------------------------------------------------------------------------
// Mock thread data keyed by conversation ID
// ---------------------------------------------------------------------------
const MOCK_THREADS: Record<string, ThreadItem[]> = {
  'conv-001': [
    {
      itemType: 'event',
      id: 'evt-001-1',
      conversationId: 'conv-001',
      eventType: 'conversation_started',
      description: 'Conversation started via LINE',
      occurredAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-001-1',
      conversationId: 'conv-001',
      senderType: 'customer',
      senderId: 'cust-001',
      senderName: 'Nattapong Wichitwong',
      content: 'สวัสดีครับ ต้องการสอบถามเรื่องการจัดส่ง',
      sentAt: new Date(Date.now() - 9 * 60 * 1000).toISOString(),
      isRead: false,
    },
    {
      itemType: 'message',
      id: 'msg-001-2',
      conversationId: 'conv-001',
      senderType: 'customer',
      senderId: 'cust-001',
      senderName: 'Nattapong Wichitwong',
      content: 'สั่งสินค้าไปเมื่อ 3 วันก่อนแต่ยังไม่ได้รับครับ',
      sentAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
      isRead: false,
    },
    {
      itemType: 'message',
      id: 'msg-001-3',
      conversationId: 'conv-001',
      senderType: 'customer',
      senderId: 'cust-001',
      senderName: 'Nattapong Wichitwong',
      content: 'เลขออเดอร์ ORD-2025-00123 ครับ',
      sentAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      isRead: false,
    },
  ],
  'conv-002': [
    {
      itemType: 'event',
      id: 'evt-002-1',
      conversationId: 'conv-002',
      eventType: 'conversation_started',
      description: 'Conversation started via Instagram',
      occurredAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-002-1',
      conversationId: 'conv-002',
      senderType: 'customer',
      senderId: 'cust-002',
      senderName: 'Supaporn Thanakit',
      content: 'Hi, I want to return an item I purchased last week.',
      sentAt: new Date(Date.now() - 19 * 60 * 1000).toISOString(),
      isRead: false,
    },
    {
      itemType: 'message',
      id: 'msg-002-2',
      conversationId: 'conv-002',
      senderType: 'customer',
      senderId: 'cust-002',
      senderName: 'Supaporn Thanakit',
      content: 'The product was damaged when I received it.',
      sentAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      isRead: false,
    },
  ],
  'conv-004': [
    {
      itemType: 'event',
      id: 'evt-004-1',
      conversationId: 'conv-004',
      eventType: 'conversation_started',
      description: 'Conversation started via LINE',
      occurredAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-004-1',
      conversationId: 'conv-004',
      senderType: 'customer',
      senderId: 'cust-004',
      senderName: 'Malee Srisook',
      content: 'สวัสดีค่ะ ขอสอบถามเรื่องสมาชิก VIP',
      sentAt: new Date(Date.now() - 89 * 60 * 1000).toISOString(),
      isRead: true,
    },
    {
      itemType: 'event',
      id: 'evt-004-2',
      conversationId: 'conv-004',
      eventType: 'agent_pickup',
      description: 'Agent Somchai picked up this conversation',
      occurredAt: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-004-2',
      conversationId: 'conv-004',
      senderType: 'agent',
      senderId: 'agent-001',
      senderName: 'Somchai',
      content: 'สวัสดีครับคุณ Malee ยินดีให้บริการครับ สอบถามเรื่องอะไรครับ?',
      sentAt: new Date(Date.now() - 79 * 60 * 1000).toISOString(),
      isRead: true,
    },
    {
      itemType: 'message',
      id: 'msg-004-3',
      conversationId: 'conv-004',
      senderType: 'customer',
      senderId: 'cust-004',
      senderName: 'Malee Srisook',
      content: 'Thank you for your help! Will check and update.',
      sentAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      isRead: true,
    },
  ],
  'conv-007': [
    {
      itemType: 'event',
      id: 'evt-007-1',
      conversationId: 'conv-007',
      eventType: 'conversation_started',
      description: 'Conversation started via LINE',
      occurredAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-007-1',
      conversationId: 'conv-007',
      senderType: 'customer',
      senderId: 'cust-007',
      senderName: 'Wanchai Boontham',
      content: 'สวัสดีครับ ขอเปลี่ยนสินค้าได้ไหมครับ สีไม่ตรงกับที่สั่ง',
      sentAt: new Date(Date.now() - 3 * 60 * 60 * 1000 + 2 * 60 * 1000).toISOString(),
      isRead: true,
    },
    {
      itemType: 'event',
      id: 'evt-007-2',
      conversationId: 'conv-007',
      eventType: 'agent_pickup',
      description: 'Agent Somchai picked up this conversation',
      occurredAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: 'msg-007-2',
      conversationId: 'conv-007',
      senderType: 'agent',
      senderId: 'agent-001',
      senderName: 'Somchai',
      content: 'ได้ครับ ขอทราบเลขออเดอร์ด้วยนะครับ',
      sentAt: new Date(Date.now() - 2.4 * 60 * 60 * 1000).toISOString(),
      isRead: true,
    },
    {
      itemType: 'message',
      id: 'msg-007-3',
      conversationId: 'conv-007',
      senderType: 'customer',
      senderId: 'cust-007',
      senderName: 'Wanchai Boontham',
      content: 'ออเดอร์ ORD-2025-00200 ครับ สั่งสีน้ำเงิน แต่ได้สีดำมาครับ',
      sentAt: new Date(Date.now() - 2.2 * 60 * 60 * 1000).toISOString(),
      isRead: false,
    },
    {
      itemType: 'message',
      id: 'msg-007-4',
      conversationId: 'conv-007',
      senderType: 'customer',
      senderId: 'cust-007',
      senderName: 'Wanchai Boontham',
      content: 'ขอเปลี่ยนสินค้าได้เลยไหมครับ หรือต้องส่งคืนก่อน?',
      sentAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      isRead: false,
    },
  ],
};

// Default thread for conversations without specific mock data
function getDefaultThread(conversationId: string): ThreadItem[] {
  return [
    {
      itemType: 'event',
      id: `evt-${conversationId}-1`,
      conversationId,
      eventType: 'conversation_started',
      description: 'Conversation started',
      occurredAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    {
      itemType: 'message',
      id: `msg-${conversationId}-1`,
      conversationId,
      senderType: 'customer',
      senderId: 'cust-unknown',
      senderName: 'Customer',
      content: 'Hello, I need some help.',
      sentAt: new Date(Date.now() - 29 * 60 * 1000).toISOString(),
      isRead: true,
    },
    {
      itemType: 'message',
      id: `msg-${conversationId}-2`,
      conversationId,
      senderType: 'agent',
      senderId: 'agent-001',
      senderName: 'Agent',
      content: 'Hi there! How can I assist you today?',
      sentAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      isRead: true,
    },
  ];
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') ?? '50', 10)));
  const cursor = searchParams.get('cursor');

  const allItems = MOCK_THREADS[id] ?? getDefaultThread(id);

  // Simple cursor-based pagination: cursor is the index of the first item to skip
  const startIndex = cursor ? parseInt(cursor, 10) : 0;
  const items = allItems.slice(startIndex, startIndex + limit);
  const nextIndex = startIndex + items.length;
  const nextCursor = nextIndex < allItems.length ? String(nextIndex) : null;

  return NextResponse.json({ items, nextCursor });
}
