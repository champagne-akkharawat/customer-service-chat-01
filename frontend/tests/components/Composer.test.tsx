import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// ----- Module mocks (must be declared before imports of mocked modules) -----

// Mock the server action
vi.mock('@/actions/messages', () => ({
  sendMessage: vi.fn(),
}));

// Mock inboxStore
vi.mock('@/stores/inboxStore', () => ({
  useInboxStore: vi.fn(),
}));

// Mock conversationStore
vi.mock('@/stores/conversationStore', () => ({
  useConversationStore: vi.fn(),
}));

// ----- Imports after mocks -----
import { Composer } from '@/components/inbox/workspace/Composer';
import { useInboxStore } from '@/stores/inboxStore';
import { useConversationStore } from '@/stores/conversationStore';
import { sendMessage } from '@/actions/messages';

// Typed mock helpers
const mockUseInboxStore = useInboxStore as unknown as ReturnType<typeof vi.fn>;
const mockUseConversationStore = useConversationStore as unknown as ReturnType<typeof vi.fn>;
const mockSendMessage = sendMessage as ReturnType<typeof vi.fn>;

// Default store states
const defaultInboxState = { selectedConversationId: null };
const defaultConvState = {
  draftMessage: '',
  setDraft: vi.fn(),
  clearDraft: vi.fn(),
  appendThreadItem: vi.fn(),
};

function setupMocks(
  inboxOverrides: Partial<typeof defaultInboxState> = {},
  convOverrides: Partial<typeof defaultConvState> = {}
) {
  const inboxState = { ...defaultInboxState, ...inboxOverrides };
  const convState = { ...defaultConvState, ...convOverrides };

  // useInboxStore is called with a selector function
  mockUseInboxStore.mockImplementation((selector: (s: typeof inboxState) => unknown) =>
    selector(inboxState)
  );

  // useConversationStore is called with a selector function
  mockUseConversationStore.mockImplementation((selector: (s: typeof convState) => unknown) =>
    selector(convState)
  );

  return { inboxState, convState };
}

beforeEach(() => {
  vi.clearAllMocks();
  defaultConvState.setDraft.mockReset();
  defaultConvState.clearDraft.mockReset();
  defaultConvState.appendThreadItem.mockReset();
  mockSendMessage.mockReset();
});

describe('Composer', () => {
  it('renders the textarea', () => {
    setupMocks();
    render(<Composer />);
    expect(screen.getByRole('textbox', { name: /message input/i })).toBeInTheDocument();
  });

  it('renders the Send button', () => {
    setupMocks();
    render(<Composer />);
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('textarea is disabled when no conversation is selected', () => {
    setupMocks({ selectedConversationId: null });
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    expect(textarea).toBeDisabled();
  });

  it('textarea is enabled when a conversation is selected', () => {
    setupMocks({ selectedConversationId: 'conv-1' });
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    expect(textarea).not.toBeDisabled();
  });

  it('Send button is disabled when draft is empty', () => {
    setupMocks({ selectedConversationId: 'conv-1' }, { draftMessage: '' });
    render(<Composer />);
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  it('Send button is disabled when draft is only whitespace', () => {
    setupMocks({ selectedConversationId: 'conv-1' }, { draftMessage: '   ' });
    render(<Composer />);
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  it('Send button is enabled when draft has content and a conversation is selected', () => {
    setupMocks({ selectedConversationId: 'conv-1' }, { draftMessage: 'Hello there' });
    render(<Composer />);
    expect(screen.getByRole('button', { name: /send/i })).not.toBeDisabled();
  });

  it('Send button is disabled when no conversation is selected even if draft has content', () => {
    setupMocks({ selectedConversationId: null }, { draftMessage: 'Hello' });
    render(<Composer />);
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  it('typing in the textarea calls setDraft with the new value', async () => {
    const setDraft = vi.fn();
    setupMocks({ selectedConversationId: 'conv-1' }, { draftMessage: '', setDraft });
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    fireEvent.change(textarea, { target: { value: 'New message' } });
    expect(setDraft).toHaveBeenCalledWith('New message');
  });

  it('clicking Send calls sendMessage with the conversation id and trimmed draft', async () => {
    const clearDraft = vi.fn();
    const appendThreadItem = vi.fn();
    const mockMessage = {
      id: 'msg-new',
      conversationId: 'conv-1',
      senderType: 'agent',
      senderId: 'agent-id',
      senderName: 'Agent',
      content: 'Hello there',
      sentAt: new Date().toISOString(),
      isRead: true,
    };
    mockSendMessage.mockResolvedValue(mockMessage);
    setupMocks(
      { selectedConversationId: 'conv-1' },
      { draftMessage: 'Hello there', clearDraft, appendThreadItem }
    );
    render(<Composer />);
    const sendBtn = screen.getByRole('button', { name: /send/i });
    fireEvent.click(sendBtn);
    expect(mockSendMessage).toHaveBeenCalledWith('conv-1', 'Hello there');
    await waitFor(() => {
      expect(clearDraft).toHaveBeenCalled();
    });
    expect(appendThreadItem).toHaveBeenCalledWith({ itemType: 'message', ...mockMessage });
  });

  it('pressing Enter in the textarea triggers send when draft is non-empty', async () => {
    const clearDraft = vi.fn();
    const mockMessage = {
      id: 'msg-x',
      conversationId: 'conv-2',
      senderType: 'agent',
      senderId: null,
      senderName: 'Agent',
      content: 'Test',
      sentAt: new Date().toISOString(),
      isRead: true,
    };
    mockSendMessage.mockResolvedValue(mockMessage);
    setupMocks(
      { selectedConversationId: 'conv-2' },
      { draftMessage: 'Test', clearDraft, appendThreadItem: vi.fn() }
    );
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(mockSendMessage).toHaveBeenCalledWith('conv-2', 'Test');
    await waitFor(() => {
      expect(clearDraft).toHaveBeenCalled();
    });
  });

  it('pressing Shift+Enter does NOT trigger send', () => {
    setupMocks(
      { selectedConversationId: 'conv-1' },
      { draftMessage: 'Hello' }
    );
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(mockSendMessage).not.toHaveBeenCalled();
  });

  it('renders the message composer container with aria-label', () => {
    setupMocks();
    render(<Composer />);
    // The Composer root is a div with aria-label="Message composer" (generic role)
    expect(screen.getByLabelText(/message composer/i)).toBeInTheDocument();
  });

  it('shows disabled placeholder text when no conversation is selected', () => {
    setupMocks({ selectedConversationId: null });
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    expect(textarea).toHaveAttribute('placeholder', 'Select a conversation to reply…');
  });

  it('shows active placeholder text when a conversation is selected', () => {
    setupMocks({ selectedConversationId: 'conv-1' });
    render(<Composer />);
    const textarea = screen.getByRole('textbox', { name: /message input/i });
    expect(textarea).toHaveAttribute('placeholder', 'Type a message…');
  });
});
