import { useAtom } from "jotai";
import { useEffect } from "react";
import { commandPaletteOpenAtom } from "../../../store/command-palette";

export function useCommandPalette() {
  const [open, setOpen] = useAtom(commandPaletteOpenAtom);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setOpen]);

  return { open, setOpen };
}
