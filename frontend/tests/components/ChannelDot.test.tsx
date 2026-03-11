import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChannelDot } from '@/components/inbox/shared/ChannelDot';
import { CHANNEL_CONFIG } from '@/types/channel';

describe('ChannelDot', () => {
  it('renders with the correct aria-label for LINE', () => {
    render(<ChannelDot channel="LINE" />);
    expect(screen.getByLabelText('LINE')).toBeInTheDocument();
  });

  it('renders with the correct aria-label for INSTAGRAM', () => {
    render(<ChannelDot channel="INSTAGRAM" />);
    expect(screen.getByLabelText('IG')).toBeInTheDocument();
  });

  it('renders with the correct aria-label for FACEBOOK', () => {
    render(<ChannelDot channel="FACEBOOK" />);
    expect(screen.getByLabelText('Facebook')).toBeInTheDocument();
  });

  it('renders the short code text for LINE', () => {
    render(<ChannelDot channel="LINE" />);
    expect(screen.getByText('L')).toBeInTheDocument();
  });

  it('renders the short code text for INSTAGRAM', () => {
    render(<ChannelDot channel="INSTAGRAM" />);
    expect(screen.getByText('I')).toBeInTheDocument();
  });

  it('renders the short code text for FACEBOOK', () => {
    render(<ChannelDot channel="FACEBOOK" />);
    expect(screen.getByText('F')).toBeInTheDocument();
  });

  it('applies the correct background color for LINE', () => {
    render(<ChannelDot channel="LINE" />);
    const dot = screen.getByLabelText('LINE');
    expect(dot).toHaveStyle({ backgroundColor: CHANNEL_CONFIG.LINE.hexColor });
  });

  it('applies the correct background color for INSTAGRAM', () => {
    render(<ChannelDot channel="INSTAGRAM" />);
    const dot = screen.getByLabelText('IG');
    expect(dot).toHaveStyle({ backgroundColor: CHANNEL_CONFIG.INSTAGRAM.hexColor });
  });

  it('applies the correct background color for FACEBOOK', () => {
    render(<ChannelDot channel="FACEBOOK" />);
    const dot = screen.getByLabelText('Facebook');
    expect(dot).toHaveStyle({ backgroundColor: CHANNEL_CONFIG.FACEBOOK.hexColor });
  });

  it('applies a custom size', () => {
    render(<ChannelDot channel="LINE" size={20} />);
    const dot = screen.getByLabelText('LINE');
    expect(dot).toHaveStyle({ width: '20px', height: '20px' });
  });
});
