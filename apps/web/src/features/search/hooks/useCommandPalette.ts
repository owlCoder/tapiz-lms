import { useAtom } from "jotai";
import { useEffect } from "react";
import { commandPaletteOpenAtom } from "../../../store/commandPaletteAtom";

export function useCommandPalette() {
  const [open, setOpen] = useAtom(commandPaletteOpenAtom);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setOpen]);

  return { open, setOpen };
}
