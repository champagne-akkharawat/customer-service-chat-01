'use client';

import { SearchBar } from './SearchBar';
import { ChannelFilterChips } from './ChannelFilterChips';
import { WaitingSection } from './WaitingSection';
import { AllChatSection } from './AllChatSection';

/**
 * 220px left column containing search, channel filter, and conversation lists.
 */
export function LeftColumn() {
  return (
    <aside
      aria-label="Left column"
      className="flex h-full w-[220px] shrink-0 flex-col border-r border-slate-200 bg-slate-50"
    >
      {/* Header */}
      <div className="border-b border-slate-200 px-3 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Inbox</h2>
      </div>

      <SearchBar />
      <ChannelFilterChips />

      {/* Scrollable list area */}
      <div className="flex-1 overflow-y-auto">
        <WaitingSection />
        <div className="my-1 border-t border-slate-200" />
        <AllChatSection />
      </div>
    </aside>
  );
}
