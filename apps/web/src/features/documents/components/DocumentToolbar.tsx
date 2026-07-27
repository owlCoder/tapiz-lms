import type { Editor } from "@tiptap/react";
import { HomeRibbon } from "./editor/HomeRibbon";
import { InsertRibbon } from "./editor/InsertRibbon";

interface Props {
  editor: Editor;
  onImageClick: () => void;
  /** Disables the image button while an upload is in flight. */
  imageUploading?: boolean;
  mode: "home" | "insert";
}

export function DocumentToolbar({ editor, onImageClick, mode, imageUploading }: Props) {
  return (
    <div className="flex min-h-22 items-stretch overflow-x-auto border-b border-border/45 bg-ink-200/55 px-2 py-1.5">
      {mode === "home" && <HomeRibbon editor={editor} />}
      {mode === "insert" && <InsertRibbon editor={editor} onImageClick={onImageClick} imageUploading={imageUploading} />}
    </div>
  );
}
