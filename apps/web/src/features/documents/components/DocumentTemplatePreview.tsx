interface PreviewNode {
  type?: string;
  text?: string;
  attrs?: { level?: number };
  content?: PreviewNode[];
}

const previewText = (node: PreviewNode): string =>
  node.text ?? node.content?.map(previewText).join(" ").trim() ?? "";

function PreviewBlock({ node }: { node: PreviewNode }) {
  const text = previewText(node);
  if (node.type === "heading") {
    const primary = node.attrs?.level === 1;
    return (
      <div
        className={`${primary ? "text-[0.375rem] leading-[0.5rem]" : "text-[0.3125rem] leading-[0.4375rem]"} truncate font-bold text-slate-800`}
      >
        {text || (
          <span className="block h-1.5 w-3/5 rounded-full bg-slate-700" />
        )}
      </div>
    );
  }
  if (node.type === "paragraph") {
    return text ? (
      <div className="truncate text-[0.25rem] leading-[0.375rem] text-slate-500">
        {text}
      </div>
    ) : (
      <div className="space-y-0.5">
        <span className="block h-0.5 w-full rounded-full bg-slate-200" />
        <span className="block h-0.5 w-4/5 rounded-full bg-slate-200" />
      </div>
    );
  }
  if (node.type === "bulletList" || node.type === "orderedList") {
    return (
      <div className="space-y-0.5">
        {(node.content ?? []).slice(0, 4).map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-1 text-[0.25rem] leading-[0.3125rem] text-slate-500"
          >
            <span className="w-2 shrink-0 text-right text-blue-500">
              {node.type === "orderedList" ? `${index + 1}.` : "•"}
            </span>
            <span className="truncate">
              {previewText(item) || "________________________"}
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (node.type === "table") {
    const rows = (node.content ?? []).slice(0, 4);
    const columnCount = Math.max(1, Math.min(4, rows[0]?.content?.length ?? 1));
    return (
      <div className="overflow-hidden rounded-[2px] border border-slate-200">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="grid border-b border-slate-200 last:border-b-0"
            style={{
              gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
            }}
          >
            {(row.content ?? [])
              .slice(0, columnCount)
              .map((cell, cellIndex) => (
                <span
                  key={cellIndex}
                  className={`h-3 truncate border-r border-slate-200 px-0.5 text-[0.21875rem] leading-3 last:border-r-0 ${rowIndex === 0 ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-400"}`}
                >
                  {previewText(cell)}
                </span>
              ))}
          </div>
        ))}
      </div>
    );
  }
  return text ? (
    <div className="truncate text-[0.25rem] text-slate-400">{text}</div>
  ) : null;
}

export function DocumentTemplatePreview({
  content,
  icon,
  loading,
}: {
  content: unknown[];
  icon: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[10.75rem]">
      <div className="absolute inset-x-2.5 top-2 h-full rotate-2 rounded-lg border border-border/35 bg-ink-300/65" />
      <div className="tapiz-doc-paper relative aspect-[210/282] overflow-hidden rounded-lg border border-slate-200 px-3 py-3 shadow-lg">
        <span className="absolute right-0 top-0 h-8 w-8 border-b border-l border-slate-200 bg-slate-50 [clip-path:polygon(100%_0,100%_100%,0_0)]" />
        <span className="mb-2 flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
          {icon}
        </span>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <span className="block h-1.5 w-3/5 rounded-full bg-slate-300" />
            <span className="block h-1 w-full rounded-full bg-slate-200" />
            <span className="block h-1 w-5/6 rounded-full bg-slate-200" />
            <span className="mt-3 block h-12 rounded border border-slate-200 bg-slate-50" />
          </div>
        ) : content.length ? (
          <div className="space-y-1.5">
            {(content as PreviewNode[]).slice(0, 10).map((node, index) => (
              <PreviewBlock key={index} node={node} />
            ))}
          </div>
        ) : (
          <div className="mt-5 space-y-2">
            <span className="block h-1 w-full rounded-full bg-slate-100" />
            <span className="block h-1 w-5/6 rounded-full bg-slate-100" />
            <span className="block h-1 w-2/3 rounded-full bg-slate-100" />
          </div>
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent" />
      </div>
    </div>
  );
}
