import { useEffect } from "react";
import type { RibbonTab } from "../components/editor/ribbonTabTypes";

interface Params {
  setActiveTab: (tab: RibbonTab) => void;
}

export function useDocumentKeyboardShortcuts({ setActiveTab }: Params): void {
  useEffect(() => {
    const TABS: RibbonTab[] = ["home", "insert", "layout", "references", "review", "header", "footer"];
    const handler = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < TABS.length) {
        e.preventDefault();
        setActiveTab(TABS[idx]!);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setActiveTab]);
}
