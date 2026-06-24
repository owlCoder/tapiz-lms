import type { Editor } from "@tiptap/react";
import { HomeRibbon } from "./editor/HomeRibbon";
import { InsertRibbon } from "./editor/InsertRibbon";

interface Props {
  editor: Editor;
  onImageClick: () => void;
  mode: "home" | "insert";
}

export function DocumentToolbar({ editor, onImageClick, mode }: Props) {
  return (
    <div
      className="flex items-stretch overflow-x-auto px-1 py-1"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      {mode === "home" && <HomeRibbon editor={editor} />}
      {mode === "insert" && <InsertRibbon editor={editor} onImageClick={onImageClick} />}
    </div>
  );
}
