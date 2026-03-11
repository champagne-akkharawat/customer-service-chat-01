import { describe, it, expect, beforeEach } from 'vitest';
import { useConversationStore } from '@/stores/conversationStore';
import type { ThreadItem } from '@/types/message';

const makeMessage = (id: string): ThreadItem => ({
  itemType: 'message',
  id,
  conversationId: 'conv-1',
  senderType: 'customer',
  senderId: 'cust-1',
  senderName: 'Alice',
  content: 'Hello',
  sentAt: '2024-01-01T10:00:00Z',
  isRead: false,
});

const makeEvent = (id: string): ThreadItem => ({
  itemType: 'event',
  id,
  conversationId: 'conv-1',
  eventType: 'agent_pickup',
  description: 'Agent picked up',
  occurredAt: '2024-01-01T10:01:00Z',
});

beforeEach(() => {
  useConversationStore.setState({
    threadItems: [],
    isLoading: false,
    draftMessage: '',
  });
});

describe('setThread', () => {
  it('replaces thread items', () => {
    useConversationStore.getState().setThread([makeMessage('msg-1'), makeMessage('msg-2')]);
    expect(useConversationStore.getState().threadItems).toHaveLength(2);
  });

  it('accepts mixed message and event items', () => {
    useConversationStore.getState().setThread([makeMessage('msg-1'), makeEvent('evt-1')]);
    const items = useConversationStore.getState().threadItems;
    expect(items[0].itemType).toBe('message');
    expect(items[1].itemType).toBe('event');
  });
});

describe('appendThreadItem', () => {
  it('appends a message to an existing thread', () => {
    useConversationStore.getState().setThread([makeMessage('msg-1')]);
    useConversationStore.getState().appendThreadItem(makeMessage('msg-2'));
    expect(useConversationStore.getState().threadItems).toHaveLength(2);
    expect(useConversationStore.getState().threadItems[1].id).toBe('msg-2');
  });

  it('appends to an empty thread', () => {
    useConversationStore.getState().appendThreadItem(makeEvent('evt-1'));
    expect(useConversationStore.getState().threadItems).toHaveLength(1);
  });
});

describe('setDraft / clearDraft', () => {
  it('sets the draft message', () => {
    useConversationStore.getState().setDraft('Hello world');
    expect(useConversationStore.getState().draftMessage).toBe('Hello world');
  });

  it('clears the draft message', () => {
    useConversationStore.setState({ draftMessage: 'typing...' });
    useConversationStore.getState().clearDraft();
    expect(useConversationStore.getState().draftMessage).toBe('');
  });
});

describe('setLoading', () => {
  it('sets isLoading to true', () => {
    useConversationStore.getState().setLoading(true);
    expect(useConversationStore.getState().isLoading).toBe(true);
  });

  it('sets isLoading to false', () => {
    useConversationStore.setState({ isLoading: true });
    useConversationStore.getState().setLoading(false);
    expect(useConversationStore.getState().isLoading).toBe(false);
  });
});
