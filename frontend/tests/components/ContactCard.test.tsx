import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ContactCard } from '@/components/inbox/shared/ContactCard';
import type { Conversation } from '@/types/conversation';

const BASE_CONVERSATION: Conversation = {
  id: 'conv-001',
  channel: 'LINE',
  customerId: 'cust-001',
  customerDisplayName: 'Jane Doe',
  customerAvatarUrl: null,
  channelHandle: '@jane.doe',
  status: 'waiting',
  assignedAgentId: null,
  lastMessagePreview: 'Hello, I need help with my order.',
  lastActivityAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
  unreadCount: 2,
  tags: ['vip'],
  businessUnitId: 'bu-001',
};

describe('ContactCard', () => {
  it('renders the customer display name', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('renders the channel handle', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('@jane.doe')).toBeInTheDocument();
  });

  it('renders the last message preview', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('Hello, I need help with my order.')).toBeInTheDocument();
  });

  it('renders the unread count badge when unreadCount > 0', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('does not render an unread badge when unreadCount is 0', () => {
    render(
      <ContactCard
        conversation={{ ...BASE_CONVERSATION, unreadCount: 0 }}
        isSelected={false}
      />
    );
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('renders the status pill with "Waiting" for waiting status', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('Waiting')).toBeInTheDocument();
  });

  it('renders the status pill with "Ongoing" for ongoing status', () => {
    render(
      <ContactCard
        conversation={{ ...BASE_CONVERSATION, status: 'ongoing' }}
        isSelected={false}
      />
    );
    expect(screen.getByText('Ongoing')).toBeInTheDocument();
  });

  it('renders the ChannelDot with correct channel label', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByLabelText('LINE')).toBeInTheDocument();
  });

  it('renders avatar initials when no avatarUrl provided', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('applies selected styles when isSelected is true', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={true} />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-indigo-50');
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('does not apply selected styles when isSelected is false', () => {
    render(<ContactCard conversation={BASE_CONVERSATION} isSelected={false} />);
    const button = screen.getByRole('button');
    expect(button).not.toHaveClass('bg-indigo-50');
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onClick when the card is clicked', () => {
    const handleClick = vi.fn();
    render(
      <ContactCard
        conversation={BASE_CONVERSATION}
        isSelected={false}
        onClick={handleClick}
      />
    );
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('shows 99+ for unreadCount over 99', () => {
    render(
      <ContactCard
        conversation={{ ...BASE_CONVERSATION, unreadCount: 150 }}
        isSelected={false}
      />
    );
    expect(screen.getByText('99+')).toBeInTheDocument();
  });

  it('renders an img element when avatarUrl is provided', () => {
    render(
      <ContactCard
        conversation={{ ...BASE_CONVERSATION, customerAvatarUrl: 'https://example.com/avatar.png' }}
        isSelected={false}
      />
    );
    expect(screen.getByRole('img', { name: 'Jane Doe' })).toBeInTheDocument();
  });
});
