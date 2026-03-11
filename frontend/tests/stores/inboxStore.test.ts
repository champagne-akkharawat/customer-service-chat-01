import { describe, it, expect, beforeEach } from 'vitest';
import { useInboxStore, selectWaiting, selectMyOngoing, selectAllConversations } from '@/stores/inboxStore';
import type { Conversation } from '@/types/conversation';

const makeConversation = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 'conv-1',
  channel: 'LINE',
  customerId: 'cust-1',
  customerDisplayName: 'Alice',
  customerAvatarUrl: null,
  channelHandle: '@alice',
  status: 'waiting',
  assignedAgentId: null,
  lastMessagePreview: 'Hello',
  lastActivityAt: '2024-01-01T10:00:00Z',
  unreadCount: 1,
  tags: [],
  businessUnitId: 'bu-1',
  ...overrides,
});

const WAITING_CONV = makeConversation({ id: 'conv-1', status: 'waiting', lastActivityAt: '2024-01-01T10:00:00Z' });
const ONGOING_CONV = makeConversation({ id: 'conv-2', status: 'ongoing', assignedAgentId: 'agent-1', lastActivityAt: '2024-01-01T11:00:00Z' });
const RESOLVED_CONV = makeConversation({ id: 'conv-3', status: 'resolved', lastActivityAt: '2024-01-01T09:00:00Z' });
const IG_CONV = makeConversation({ id: 'conv-4', channel: 'INSTAGRAM', status: 'waiting', customerDisplayName: 'Bob', channelHandle: '@bob', lastActivityAt: '2024-01-01T08:00:00Z' });

beforeEach(() => {
  useInboxStore.setState({
    conversations: [],
    filters: { channel: 'ALL', search: '' },
    selectedConversationId: null,
  });
});

describe('setConversations', () => {
  it('replaces the conversations array', () => {
    useInboxStore.getState().setConversations([WAITING_CONV, ONGOING_CONV]);
    expect(useInboxStore.getState().conversations).toHaveLength(2);
  });
});

describe('upsertConversation', () => {
  it('appends a new conversation', () => {
    useInboxStore.getState().upsertConversation(WAITING_CONV);
    expect(useInboxStore.getState().conversations).toHaveLength(1);
  });

  it('updates an existing conversation in-place', () => {
    useInboxStore.getState().setConversations([WAITING_CONV]);
    const updated = { ...WAITING_CONV, unreadCount: 5 };
    useInboxStore.getState().upsertConversation(updated);
    const convs = useInboxStore.getState().conversations;
    expect(convs).toHaveLength(1);
    expect(convs[0].unreadCount).toBe(5);
  });
});

describe('removeConversation', () => {
  it('removes the conversation by id', () => {
    useInboxStore.getState().setConversations([WAITING_CONV, ONGOING_CONV]);
    useInboxStore.getState().removeConversation('conv-1');
    expect(useInboxStore.getState().conversations).toHaveLength(1);
    expect(useInboxStore.getState().conversations[0].id).toBe('conv-2');
  });

  it('clears selectedConversationId when the selected conv is removed', () => {
    useInboxStore.setState({ conversations: [WAITING_CONV], selectedConversationId: 'conv-1' });
    useInboxStore.getState().removeConversation('conv-1');
    expect(useInboxStore.getState().selectedConversationId).toBeNull();
  });

  it('preserves selectedConversationId when a different conv is removed', () => {
    useInboxStore.setState({ conversations: [WAITING_CONV, ONGOING_CONV], selectedConversationId: 'conv-2' });
    useInboxStore.getState().removeConversation('conv-1');
    expect(useInboxStore.getState().selectedConversationId).toBe('conv-2');
  });
});

describe('setSelectedConversation', () => {
  it('sets the selected id', () => {
    useInboxStore.getState().setSelectedConversation('conv-1');
    expect(useInboxStore.getState().selectedConversationId).toBe('conv-1');
  });

  it('can clear selection with null', () => {
    useInboxStore.setState({ selectedConversationId: 'conv-1' });
    useInboxStore.getState().setSelectedConversation(null);
    expect(useInboxStore.getState().selectedConversationId).toBeNull();
  });
});

describe('setSearch', () => {
  it('updates filters.search', () => {
    useInboxStore.getState().setSearch('hello');
    expect(useInboxStore.getState().filters.search).toBe('hello');
  });

  it('preserves channel filter', () => {
    useInboxStore.setState({ filters: { channel: 'LINE', search: '' } });
    useInboxStore.getState().setSearch('test');
    expect(useInboxStore.getState().filters.channel).toBe('LINE');
  });
});

describe('setChannelFilter', () => {
  it('updates filters.channel', () => {
    useInboxStore.getState().setChannelFilter('INSTAGRAM');
    expect(useInboxStore.getState().filters.channel).toBe('INSTAGRAM');
  });

  it('preserves search filter', () => {
    useInboxStore.setState({ filters: { channel: 'ALL', search: 'foo' } });
    useInboxStore.getState().setChannelFilter('FACEBOOK');
    expect(useInboxStore.getState().filters.search).toBe('foo');
  });
});

describe('selectWaiting', () => {
  beforeEach(() => {
    useInboxStore.getState().setConversations([WAITING_CONV, ONGOING_CONV, RESOLVED_CONV, IG_CONV]);
  });

  it('returns only waiting conversations', () => {
    const result = selectWaiting(useInboxStore.getState());
    expect(result.every((c) => c.status === 'waiting')).toBe(true);
  });

  it('filters by channel when filter is set', () => {
    useInboxStore.getState().setChannelFilter('INSTAGRAM');
    const result = selectWaiting(useInboxStore.getState());
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('conv-4');
  });

  it('filters by search term (display name)', () => {
    useInboxStore.getState().setSearch('alice');
    const result = selectWaiting(useInboxStore.getState());
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('conv-1');
  });

  it('sorts by lastActivityAt descending', () => {
    const result = selectWaiting(useInboxStore.getState());
    const dates = result.map((c) => new Date(c.lastActivityAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });
});

describe('selectMyOngoing', () => {
  beforeEach(() => {
    useInboxStore.getState().setConversations([WAITING_CONV, ONGOING_CONV, RESOLVED_CONV]);
  });

  it('returns only ongoing conversations assigned to the given agent', () => {
    const result = selectMyOngoing('agent-1')(useInboxStore.getState());
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('conv-2');
  });

  it('returns empty array for unknown agent', () => {
    const result = selectMyOngoing('agent-999')(useInboxStore.getState());
    expect(result).toHaveLength(0);
  });
});

describe('selectAllConversations', () => {
  beforeEach(() => {
    useInboxStore.getState().setConversations([WAITING_CONV, ONGOING_CONV, RESOLVED_CONV, IG_CONV]);
  });

  it('returns all conversations when filter is ALL', () => {
    const result = selectAllConversations(useInboxStore.getState());
    expect(result).toHaveLength(4);
  });

  it('filters by channel', () => {
    useInboxStore.getState().setChannelFilter('LINE');
    const result = selectAllConversations(useInboxStore.getState());
    expect(result.every((c) => c.channel === 'LINE')).toBe(true);
  });

  it('sorts by lastActivityAt descending', () => {
    const result = selectAllConversations(useInboxStore.getState());
    const dates = result.map((c) => new Date(c.lastActivityAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });
});
