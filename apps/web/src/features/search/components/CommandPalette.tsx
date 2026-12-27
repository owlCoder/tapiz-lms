import { createPortal } from "react-dom";
import { useAtom } from "jotai";
import { commandPaletteOpenAtom } from "../../../store/command-palette";
import type { NavEntry } from "../../../types/NavItem";
import { SearchDialog } from "./SearchDialog";
import "./command-palette.css";

/** Search over the pages, subjects, students and actions of the signed-in role. */
export function CommandPalette({ navItems }: { navItems: NavEntry[] }) {
  const [open, setOpen] = useAtom(commandPaletteOpenAtom);
  if (!open) return null;
  return createPortal(<SearchDialog navItems={navItems} onClose={() => setOpen(false)} />, document.body);
}
