export const CHANNELS = ['LINE', 'INSTAGRAM', 'FACEBOOK'] as const;
export type Channel = typeof CHANNELS[number];

export interface ChannelConfig {
  id: Channel;
  label: string;
  hexColor: string;
  shortCode: string; // 'L' | 'I' | 'F'
}

export const CHANNEL_CONFIG: Record<Channel, ChannelConfig> = {
  LINE:      { id: 'LINE',      label: 'LINE',     hexColor: '#06b050', shortCode: 'L' },
  INSTAGRAM: { id: 'INSTAGRAM', label: 'IG',       hexColor: '#e1306c', shortCode: 'I' },
  FACEBOOK:  { id: 'FACEBOOK',  label: 'Facebook', hexColor: '#1877f2', shortCode: 'F' },
};
