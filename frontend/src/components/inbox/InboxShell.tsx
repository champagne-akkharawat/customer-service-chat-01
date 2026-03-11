'use client';

import { LeftColumn } from './left-column/LeftColumn';
import { SecondaryColumn } from './secondary-column/SecondaryColumn';
import { MainWorkspace } from './workspace/MainWorkspace';

export function InboxShell() {
  return (
    <div className="flex h-full w-full min-w-[1280px] flex-row overflow-hidden">
      {/* LeftColumn — 220px */}
      <LeftColumn />

      {/* SecondaryColumn — 200px */}
      <SecondaryColumn />

      {/* MainWorkspace — flex-1 */}
      <MainWorkspace />

      {/* RightPanel — 240px */}
      <div
        aria-label="Right panel"
        className="flex h-full w-[240px] shrink-0 flex-col border-l border-slate-200 bg-white"
      />
    </div>
  );
}
