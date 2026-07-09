import { useSetAtom } from "jotai";
import { Search } from "@tapizlabs/ui";
import { commandPaletteOpenAtom } from "../../../store/command-palette";
import { useNamespace } from "../../../i18n/useNamespace";

export function PageSearchBar() {
  const { t } = useNamespace("common");
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <div className="sticky top-0 z-20 mb-6 flex justify-center border-b border-border bg-ink-100 px-4 py-3">
      <button
        onClick={() => setOpen(true)}
        className="flex h-9 w-full cursor-text items-center gap-3 rounded-md border border-border-hi bg-ink-300 px-4 text-left sm:max-w-xl"
      >
        <Search size={14} className="shrink-0 text-primary-400" />
        <span className="text-[13px] flex-1 text-txt-3">
          {t("commandPalette.placeholder")}
        </span>
        <kbd className="shrink-0 rounded-xs border border-border-hi bg-ink-400 px-1.5 py-0.5 text-[10px] font-medium text-txt-4">
          Ctrl+K
        </kbd>
      </button>
    </div>
  );
}
