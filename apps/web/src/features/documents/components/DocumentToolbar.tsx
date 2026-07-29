import type { Editor } from "@tiptap/react";
import { HomeRibbon } from "./editor/HomeRibbon";
import { InsertRibbon } from "./editor/InsertRibbon";

interface Props {
  editor: Editor;
  onImageClick: () => void;
  /** Disables the image button while an upload is in flight. */
  imageUploading?: boolean;
  /** Opens the link dialog for the current selection. */
  onLinkClick: () => void;
  mode: "home" | "insert";
}

/* Outer chrome (height, border, background, scrolling) belongs to the ribbon wrapper in
   `DocumentEditor`, so every tab is exactly the same height. Nesting a second bordered,
   min-height box in here made the Home ribbon taller than its container and clipped its
   second row of controls. */
export function DocumentToolbar({ editor, onImageClick, mode, imageUploading, onLinkClick }: Props) {
  return (
    <>
      {mode === "home" && <HomeRibbon editor={editor} />}
      {mode === "insert" && <InsertRibbon editor={editor} onImageClick={onImageClick} imageUploading={imageUploading} onLinkClick={onLinkClick} />}
    </>
  );
}
