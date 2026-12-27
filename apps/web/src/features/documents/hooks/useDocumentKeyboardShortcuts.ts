import { useEffect } from "react";

interface Params {
  onFind: () => void;
  /** Ctrl/Cmd+S handler. Omitted when the document is read-only. */
  onSave?: (() => void) | undefined;
}

export function useDocumentKeyboardShortcuts({ onFind, onSave }: Params): void {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      // The browser's "save page" is suppressed even when there is nothing to save: a download of
      // the page as HTML is never what someone pressing Ctrl+S in an editor wants.
      if (key !== "s" && key !== "f") return;
      event.preventDefault();
      if (key === "s") onSave?.();
      else onFind();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onFind, onSave]);
}
