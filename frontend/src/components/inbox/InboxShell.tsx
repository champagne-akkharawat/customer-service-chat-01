'use client';

export function InboxShell() {
  return (
    <div className="flex h-full w-full min-w-[1280px] flex-row overflow-hidden">
      {/* LeftColumn — 220px */}
      <div
        aria-label="Left column"
        className="flex h-full w-[220px] shrink-0 flex-col border-r border-slate-200 bg-slate-50"
      />

      {/* SecondaryColumn — 200px */}
      <div
        aria-label="Secondary column"
        className="flex h-full w-[200px] shrink-0 flex-col border-r border-slate-200 bg-slate-50"
      />

      {/* MainWorkspace — flex-1 */}
      <div
        aria-label="Main workspace"
        className="flex min-w-0 flex-1 flex-col bg-white"
      />

      {/* RightPanel — 240px */}
      <div
        aria-label="Right panel"
        className="flex h-full w-[240px] shrink-0 flex-col border-l border-slate-200 bg-white"
      />
    </div>
  );
}
