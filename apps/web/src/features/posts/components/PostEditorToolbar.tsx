import type { ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";

interface Tool {
  key: string;
  /** What the button shows; its name is read from `posts.editor.<key>`. */
  face: ReactNode;
  mark?: [string, Record<string, unknown>?];
  run: (editor: Editor) => void;
}

const GROUPS: Tool[][] = [
  [
    { key: "bold", face: <b>B</b>, mark: ["bold"], run: (editor) => editor.chain().focus().toggleBold().run() },
    { key: "italic", face: <i>I</i>, mark: ["italic"], run: (editor) => editor.chain().focus().toggleItalic().run() },
    { key: "strike", face: <s>S</s>, mark: ["strike"], run: (editor) => editor.chain().focus().toggleStrike().run() },
    { key: "code", face: <span className="font-mono">`</span>, mark: ["code"], run: (editor) => editor.chain().focus().toggleCode().run() },
  ],
  [
    { key: "heading1", face: "H1", mark: ["heading", { level: 1 }], run: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { key: "heading2", face: "H2", mark: ["heading", { level: 2 }], run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { key: "heading3", face: "H3", mark: ["heading", { level: 3 }], run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  ],
  [
    { key: "bulletList", face: "•≡", mark: ["bulletList"], run: (editor) => editor.chain().focus().toggleBulletList().run() },
    { key: "orderedList", face: "1≡", mark: ["orderedList"], run: (editor) => editor.chain().focus().toggleOrderedList().run() },
    { key: "blockquote", face: "❝", mark: ["blockquote"], run: (editor) => editor.chain().focus().toggleBlockquote().run() },
    { key: "codeBlock", face: <span className="font-mono">{"</>"}</span>, mark: ["codeBlock"], run: (editor) => editor.chain().focus().toggleCodeBlock().run() },
  ],
  [
    { key: "undo", face: "↩", run: (editor) => editor.chain().focus().undo().run() },
    { key: "redo", face: "↪", run: (editor) => editor.chain().focus().redo().run() },
  ],
];

export function PostEditorToolbar({ editor }: { editor: Editor }) {
  const { t } = useTranslation("subjects");
  // Re-read which marks apply whenever the selection or the text changes.
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => GROUPS.flat().filter((tool) => tool.mark && current.isActive(...tool.mark)).map((tool) => tool.key),
  });

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-border px-2 py-1.5">
      {GROUPS.map((group, index) => (
        <div key={group[0].key} className={`flex gap-0.5 ${index > 0 ? "border-l border-border pl-1 ml-0.5" : ""}`}>
          {group.map((tool) => (
            <button
              key={tool.key}
              type="button"
              title={t(`posts.editor.${tool.key}`)}
              aria-label={t(`posts.editor.${tool.key}`)}
              aria-pressed={tool.mark ? active.includes(tool.key) : undefined}
              onClick={() => tool.run(editor)}
              className={`flex size-8 items-center justify-center rounded-md text-xs font-semibold ${active.includes(tool.key) ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "text-txt-3 hover:bg-ink-300 hover:text-txt-1"}`}
            >
              {tool.face}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
