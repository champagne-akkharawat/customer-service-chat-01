interface TagsSectionProps {
  tags: string[];
}

export function TagsSection({ tags }: TagsSectionProps) {
  return (
    <div className="px-4 py-4">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Tags
      </h3>
      {tags.length === 0 ? (
        <p className="text-xs text-slate-400">No tags</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
