import { useSetAtom } from "jotai";
import { commandPaletteOpenAtom } from "../../../store/commandPaletteAtom";
import { useNamespace } from "../../../i18n/useNamespace";
import { Search } from "../icons";

export function PageSearchBar() {
  const { t } = useNamespace("common");
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <div className="sticky top-0 z-20 mb-6 py-3 px-4 border-b border-border flex justify-center"
      style={{ background: "var(--color-ink-100)" }}
    >
      <button
        onClick={() => setOpen(true)}
        className="flex w-full sm:max-w-xl items-center gap-3 px-4 h-9 text-left cursor-text"
        style={{
          background: "var(--color-ink-300)",
          border: "1px solid var(--color-border-hi)",
          borderLeft: "2px solid var(--color-primary-400)",
        }}
      >
        <Search size={14} className="shrink-0 text-primary-400" />
        <span className="font-mono text-[12px] flex-1 tracking-tight text-txt-3">
          {t("commandPalette.placeholder")}
        </span>
        <kbd className="font-mono text-[9px] text-txt-4 border border-border-hi px-1.5 py-0.5 shrink-0 tracking-wide"
          style={{ background: "var(--color-ink-400)" }}
        >
          Ctrl+K
        </kbd>
      </button>
    </div>
  );
}
