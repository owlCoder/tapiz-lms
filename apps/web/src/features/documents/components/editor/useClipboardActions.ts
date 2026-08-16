import type { Editor } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { useTranslation } from "react-i18next";
import { useToast } from "../../../../shared/hooks/useToast";

/*
 * A NodeSelection (e.g. a selected image) has no useful `textBetween` — copying it as plain text
 * today silently loses the node entirely (a pre-existing gap this MIME type closes as a side
 * effect). Writing the node's own JSON to a custom clipboard type, alongside a plain-text
 * fallback, lets paste round-trip floating-image attrs (`floating`/`flowY`/`x`) that plain text
 * cannot carry, while still degrading gracefully when pasted somewhere else (a plain-text target
 * just sees the fallback string).
 */
const NODE_CLIPBOARD_MIME = "application/x-tapiz-tiptap-node+json";

export function useClipboardActions(editor: Editor) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();

  const getSelectedText = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty) return "";
    return editor.state.doc.textBetween(from, to, "\n");
  };

  const getSelectedNodeJson = (): unknown | null => {
    const { selection } = editor.state;
    return selection instanceof NodeSelection ? selection.node.toJSON() : null;
  };

  const copySelection = async () => {
    const nodeJson = getSelectedNodeJson();
    const text = getSelectedText();
    if (!nodeJson && !text.trim()) return showToast(t("editor.noSelection"), false);
    try {
      if (nodeJson) {
        const fallbackText = text.trim() || " ";
        await navigator.clipboard.write([
          new ClipboardItem({
            [NODE_CLIPBOARD_MIME]: new Blob([JSON.stringify(nodeJson)], { type: NODE_CLIPBOARD_MIME }),
            "text/plain": new Blob([fallbackText], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      showToast(t("editor.copyDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const cutSelection = async () => {
    const nodeJson = getSelectedNodeJson();
    const text = getSelectedText();
    if (!nodeJson && !text.trim()) return showToast(t("editor.noSelection"), false);
    try {
      if (nodeJson) {
        const fallbackText = text.trim() || " ";
        await navigator.clipboard.write([
          new ClipboardItem({
            [NODE_CLIPBOARD_MIME]: new Blob([JSON.stringify(nodeJson)], { type: NODE_CLIPBOARD_MIME }),
            "text/plain": new Blob([fallbackText], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      editor.chain().focus().deleteSelection().run();
      showToast(t("editor.cutDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const pasteSelection = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        if (!item.types.includes(NODE_CLIPBOARD_MIME)) continue;
        const blob = await item.getType(NODE_CLIPBOARD_MIME);
        const json = JSON.parse(await blob.text()) as { type?: string };
        // Only ever a single previously-copied node (images today); anything else falls through
        // to the plain-text path below rather than trusting an arbitrary node shape.
        if (json.type === "image") {
          editor.chain().focus().insertContent(json).run();
          showToast(t("editor.pasteDone"), true);
          return;
        }
      }
      const text = await navigator.clipboard.readText();
      if (!text) return;
      editor.chain().focus().insertContent(text).run();
      showToast(t("editor.pasteDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  return { copySelection, cutSelection, pasteSelection };
}
