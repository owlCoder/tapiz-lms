import { useEffect } from "react";
import type { RibbonTab } from "../components/editor/ribbonTabTypes";

interface Params {
  setActiveTab: (tab: RibbonTab) => void;
  /** Ctrl/Cmd+S handler. Omitted when the document is read-only, leaving the browser default. */
  onSave?: (() => void) | undefined;
}

export function useDocumentKeyboardShortcuts({ setActiveTab, onSave }: Params): void {
  useEffect(() => {
    const TABS: RibbonTab[] = ["home", "insert", "layout", "references", "review", "header", "footer"];
    const handler = (e: KeyboardEvent) => {
      /*
       * Ctrl/Cmd+S saves the document instead of opening the browser's "save page" dialog.
       *
       * The default is suppressed even when there is nothing to save (read-only document, lease held
       * by someone else): returning early let the browser offer to download the page as HTML, which
       * is never what someone pressing Ctrl+S in an editor wants. Swallowing the key and doing
       * nothing is the lesser surprise.
       */
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave?.();
        return;
      }
      if (!e.altKey) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < TABS.length) {
        e.preventDefault();
        setActiveTab(TABS[idx]!);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setActiveTab, onSave]);
}
