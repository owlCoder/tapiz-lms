import { useEditor, EditorContent, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";
import { PostEditorToolbar } from "./PostEditorToolbar";
import { normalizePostEditorContent, parsePostEditorContent } from "./post-list/utils";

interface PostEditorProps {
  content: string;
  onChange: (json: string) => void;
  readOnly?: boolean;
  placeholder?: string;
}

export function PostEditor({ content, onChange, readOnly = false, placeholder = "" }: PostEditorProps) {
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
    <div className="flex flex-col overflow-hidden rounded-[10px] border border-border-hi bg-ink-200 focus-within:border-txt-1">
      <PostEditorToolbar editor={editor} />

      {/* Clicking anywhere in the padded area focuses the editor, not just its first line. */}
      <div
        className="tiptap-editor max-h-128 min-h-40 cursor-text overflow-y-auto p-3 text-sm text-txt-1 [&_.ProseMirror]:outline-none"
        onMouseDown={(event) => {
          if (!(event.target as HTMLElement).closest(".ProseMirror")) {
            event.preventDefault();
            editor.chain().focus("end").run();
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
