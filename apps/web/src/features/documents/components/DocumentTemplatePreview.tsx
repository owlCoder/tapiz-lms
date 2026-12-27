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
        className={`${primary ? "text-[0.375rem] leading-[0.5rem]" : "text-[0.3125rem] leading-[0.4375rem]"} truncate font-bold text-neutral-800`}
      >
        {text || (
          <span className="block h-1.5 w-3/5 rounded-full bg-neutral-700" />
        )}
      </div>
    );
  }
  if (node.type === "paragraph") {
    return text ? (
      <div className="truncate text-[0.25rem] leading-[0.375rem] text-neutral-500">
        {text}
      </div>
    ) : (
      <div className="space-y-0.5">
        <span className="block h-0.5 w-full rounded-full bg-neutral-200" />
        <span className="block h-0.5 w-4/5 rounded-full bg-neutral-200" />
      </div>
    );
  }
  if (node.type === "bulletList" || node.type === "orderedList") {
    return (
      <div className="space-y-0.5">
        {(node.content ?? []).slice(0, 4).map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-1 text-[0.25rem] leading-[0.3125rem] text-neutral-500"
          >
            <span className="w-2 shrink-0 text-right text-neutral-500">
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
      <div className="overflow-hidden rounded-[2px] border border-neutral-200">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="grid border-b border-neutral-200 last:border-b-0"
            style={{
              gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
            }}
          >
            {(row.content ?? [])
              .slice(0, columnCount)
              .map((cell, cellIndex) => (
                <span
                  key={cellIndex}
                  className={`h-3 truncate border-r border-neutral-200 px-0.5 text-[0.21875rem] leading-3 last:border-r-0 ${rowIndex === 0 ? "bg-neutral-100 font-semibold text-neutral-700" : "text-neutral-400"}`}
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
    <div className="truncate text-[0.25rem] text-neutral-400">{text}</div>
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
    <div className="mx-auto w-full max-w-[10.75rem]">
      {/* Paper stays white in both themes, like the sheet in the editor. */}
      <div className="tapiz-doc-paper relative aspect-[210/282] overflow-hidden rounded-sm border border-(--tapiz-card-border) bg-white px-3 py-3 shadow-(--tapiz-card-shadow)">
        <span className="mb-2 flex size-6 items-center justify-center rounded-md bg-neutral-100 text-neutral-700">
          {icon}
        </span>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <span className="block h-1.5 w-3/5 rounded-full bg-neutral-300" />
            <span className="block h-1 w-full rounded-full bg-neutral-200" />
            <span className="block h-1 w-5/6 rounded-full bg-neutral-200" />
            <span className="mt-3 block h-12 rounded border border-neutral-200 bg-neutral-50" />
          </div>
        ) : content.length ? (
          <div className="space-y-1.5">
            {(content as PreviewNode[]).slice(0, 10).map((node, index) => (
              <PreviewBlock key={index} node={node} />
            ))}
          </div>
        ) : (
          <div className="mt-5 space-y-2">
            <span className="block h-1 w-full rounded-full bg-neutral-100" />
            <span className="block h-1 w-5/6 rounded-full bg-neutral-100" />
            <span className="block h-1 w-2/3 rounded-full bg-neutral-100" />
          </div>
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent" />
      </div>
    </div>
  );
}
