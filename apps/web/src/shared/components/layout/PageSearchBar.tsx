import { useSetAtom } from "jotai";
import { Search } from "@tapizlabs/ui";
import { commandPaletteOpenAtom } from "../../../store/command-palette";
import { useNamespace } from "../../../i18n/useNamespace";

export function PageSearchBar() {
  const { t } = useNamespace("common");
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <div className="sticky top-0 z-20 mb-6 flex justify-center border-b border-(--tapiz-card-border) bg-(--tapiz-bg-sheet)/85 px-4 py-3.5 backdrop-blur-xl">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex h-11 w-full cursor-text items-center gap-3 rounded-xl border border-(--tapiz-card-border) bg-ink-200 px-3.5 text-left shadow-(--tapiz-btn-shadow) transition-[border-color,background-color,box-shadow] hover:border-border-hi hover:bg-ink-300/60 sm:max-w-2xl"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-txt-3 transition-colors group-hover:text-txt-1">
          <Search size={14} />
        </span>
        <span className="flex-1 text-sm text-txt-3">
          {t("commandPalette.placeholder")}
        </span>
        <kbd className="shrink-0 rounded-md border border-(--tapiz-card-border) bg-ink-300 px-2 py-0.5 font-mono text-2xs font-medium text-txt-3">
          Ctrl+K
        </kbd>
      </button>
    </div>
  );
}
