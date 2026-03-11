/**
 * Animated placeholder that mirrors the shape of ContactCard.
 * Used while conversations are loading.
 */
export function ContactCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex w-full animate-pulse items-start gap-2.5 px-3 py-2.5"
    >
      {/* Avatar circle */}
      <div className="relative mt-0.5 shrink-0">
        <div className="h-9 w-9 rounded-full bg-slate-200" />
        {/* Channel dot placeholder */}
        <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-slate-200" />
      </div>

      {/* Text lines */}
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Top row: name + time */}
        <div className="flex items-center justify-between gap-1">
          <div className="h-3.5 w-28 rounded bg-slate-200" />
          <div className="h-3 w-8 rounded bg-slate-200" />
        </div>
        {/* Channel handle */}
        <div className="h-3 w-20 rounded bg-slate-200" />
        {/* Message preview */}
        <div className="h-3 w-40 rounded bg-slate-200" />
        {/* Status pill */}
        <div className="h-4 w-14 rounded-full bg-slate-200" />
      </div>
    </div>
  );
}
