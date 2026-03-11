'use client';

import { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useInboxStore } from '@/stores/inboxStore';

/**
 * Controlled search input that debounces and dispatches to inboxStore.setSearch.
 */
export function SearchBar() {
  const setSearch = useInboxStore((s) => s.setSearch);
  const [value, setValue] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSearch(value);
    }, 300);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value, setSearch]);

  return (
    <div className="relative px-3 py-2">
      <Search
        size={14}
        className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="text"
        placeholder="Search..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-7 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-300"
        aria-label="Search conversations"
      />
    </div>
  );
}
