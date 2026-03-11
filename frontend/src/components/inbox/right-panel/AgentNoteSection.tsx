'use client';

import { useState, useRef, useCallback } from 'react';

interface AgentNoteSectionProps {
  initialNote: string;
  onSave: (note: string) => Promise<void>;
}

type SaveState = 'idle' | 'saving' | 'saved';

export function AgentNoteSection({ initialNote, onSave }: AgentNoteSectionProps) {
  const [value, setValue] = useState(initialNote);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleBlur = useCallback(() => {
    // Clear any existing timer
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      setSaveState('saving');
      try {
        await onSave(value);
        setSaveState('saved');
        // Reset to idle after brief "Saved" display
        setTimeout(() => setSaveState('idle'), 1500);
      } catch {
        setSaveState('idle');
      }
    }, 500);
  }, [value, onSave]);

  return (
    <div className="px-4 py-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Agent Note
        </h3>
        {saveState === 'saving' && (
          <span className="text-[10px] text-slate-400">Saving…</span>
        )}
        {saveState === 'saved' && (
          <span className="text-[10px] text-green-600">Saved</span>
        )}
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleBlur}
        rows={4}
        placeholder="Add a note…"
        className="w-full resize-none rounded-md border border-yellow-200 bg-yellow-50 px-2.5 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-yellow-300"
      />
    </div>
  );
}
