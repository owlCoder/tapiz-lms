import { useEditor, EditorContent, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { normalizePostEditorContent, parsePostEditorContent } from "./post-list/utils";

interface PostEditorProps {
  content: string;
  onChange: (json: string) => void;
  readOnly?: boolean;
  placeholder?: string;
}

interface ToolbarButtonProps {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ active, onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-medium transition-colors"
      style={{
        color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
        background: active ? "color-mix(in srgb, var(--color-primary-300) 10%, transparent)" : "transparent",
        border: active ? "1px solid color-mix(in srgb, var(--color-primary-300) 20%, transparent)" : "1px solid transparent",
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)";
      }}
      onMouseLeave={e => {
        if (!active) (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)";
      }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-4 mx-0.5" style={{ background: "var(--color-border-hi)" }} />;
}

export function PostEditor({ content, onChange, readOnly = false, placeholder = "Unesite sadržaj objave..." }: PostEditorProps) {
  const { t } = useTranslation("subjects");
  const [isFocused, setIsFocused] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: { HTMLAttributes: { class: "tiptap-code-block" } } }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: "tiptap-link" } }),
      Placeholder.configure({ placeholder }),
    ],
    content: parsePostEditorContent(content) as Content,
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      onChange(JSON.stringify(editor.getJSON()));
    },
    onFocus: () => setIsFocused(true),
    onBlur: () => setIsFocused(false),
  });

  // Sync external content changes (e.g. when editing an existing post)
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    try {
      const incoming = normalizePostEditorContent(content);
      const current  = JSON.stringify(editor.getJSON());
      if (incoming !== current) {
        editor.commands.setContent(parsePostEditorContent(content) as Content);
      }
    } catch { /* ignore invalid content */ }
  }, [content, editor]);

  if (!editor) return null;

  if (readOnly) {
    return (
      <div className="tiptap-readonly prose-sm">
        <EditorContent editor={editor} />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col border transition-colors duration-150"
      style={{
        borderColor: isFocused ? "var(--color-primary-300)" : "var(--color-border-hi)",
        background: "var(--color-ink-300)",
      }}
    >
      {/* Toolbar */}
      <div
        className="flex items-center gap-0.5 px-2 py-1.5 flex-wrap"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <ToolbarButton
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title={t("posts.editor.bold")}
        >
          <span className="font-bold">B</span>
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title={t("posts.editor.italic")}
        >
          <span className="italic">I</span>
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title={t("posts.editor.strike")}
        >
          <span className="line-through">S</span>
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("code")}
          onClick={() => editor.chain().focus().toggleCode().run()}
          title={t("posts.editor.code")}
        >
          <span style={{ fontFamily: "monospace" }}>`</span>
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          title={t("posts.editor.heading1")}
        >
          H1
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title={t("posts.editor.heading2")}
        >
          H2
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title={t("posts.editor.heading3")}
        >
          H3
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title={t("posts.editor.bulletList")}
        >
          •≡
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title={t("posts.editor.orderedList")}
        >
          1≡
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title={t("posts.editor.blockquote")}
        >
          ❝
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          title={t("posts.editor.codeBlock")}
        >
          {"</>"}
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          title={t("posts.editor.undo")}
        >
          ↩
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          title={t("posts.editor.redo")}
        >
          ↪
        </ToolbarButton>
      </div>

      {/* Editor area - clicking anywhere in the padded area focuses the editor
          (not just the first line). Clicks that land inside the ProseMirror
          content keep their natural caret placement. */}
      <div
        className="tiptap-editor px-3 py-3 min-h-48 max-h-128 overflow-y-auto text-sm cursor-text [&_.ProseMirror]:outline-none"
        style={{ color: "var(--color-txt-1)" }}
        onMouseDown={(e) => {
          if (!(e.target as HTMLElement).closest(".ProseMirror")) {
            e.preventDefault();
            editor.chain().focus("end").run();
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
