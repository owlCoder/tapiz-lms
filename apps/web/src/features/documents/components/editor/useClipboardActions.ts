import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../../../shared/hooks/useToast";

export function useClipboardActions(editor: Editor) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();

  const getSelectedText = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty) return "";
    return editor.state.doc.textBetween(from, to, "\n");
  };

  const copySelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) return showToast(t("editor.noSelection"), false);
    try {
      await navigator.clipboard.writeText(text);
      showToast(t("editor.copyDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const cutSelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) return showToast(t("editor.noSelection"), false);
    try {
      await navigator.clipboard.writeText(text);
      editor.chain().focus().deleteSelection().run();
      showToast(t("editor.cutDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const pasteSelection = async () => {
    try {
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
