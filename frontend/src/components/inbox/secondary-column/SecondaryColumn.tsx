'use client';

import { MyOngoingSection } from './MyOngoingSection';

/**
 * 200px secondary column showing conversations assigned to the current agent.
 */
export function SecondaryColumn() {
  return (
    <aside
      aria-label="Secondary column"
      className="flex h-full w-[200px] shrink-0 flex-col border-r border-slate-200 bg-slate-50"
    >
      {/* Header */}
      <div className="border-b border-slate-200 px-3 py-3">
        <h2 className="text-sm font-semibold text-slate-800">My Ongoing</h2>
      </div>

      {/* Scrollable list area */}
      <div className="flex-1 overflow-y-auto">
        <MyOngoingSection />
      </div>
    </aside>
  );
}
