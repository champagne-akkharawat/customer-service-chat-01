import { CHANNEL_CONFIG } from '@/types/channel';
import type { Channel } from '@/types/channel';

interface ChannelDotProps {
  channel: Channel;
  /** Size of the dot in pixels. Defaults to 14. */
  size?: number;
}

/**
 * A small colored circle that represents the channel of a conversation.
 * Typically overlaid on an avatar (absolute-positioned by the parent).
 */
export function ChannelDot({ channel, size = 14 }: ChannelDotProps) {
  const config = CHANNEL_CONFIG[channel];

  return (
    <span
      aria-label={config.label}
      title={config.label}
      style={{
        width: size,
        height: size,
        backgroundColor: config.hexColor,
      }}
      className="inline-flex items-center justify-center rounded-full text-white"
    >
      <span
        style={{ fontSize: size * 0.55, lineHeight: 1 }}
        className="select-none font-bold"
      >
        {config.shortCode}
      </span>
    </span>
  );
}
