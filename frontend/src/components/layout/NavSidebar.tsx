'use client';

import { Inbox } from 'lucide-react';

export function NavSidebar() {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed left-0 top-0 z-10 flex h-screen w-[52px] flex-col items-center bg-slate-900 py-3"
    >
      <div className="flex flex-col items-center gap-1">
        <a
          href="/inbox"
          aria-label="Inbox"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <Inbox size={20} />
        </a>
      </div>
    </nav>
  );
}
