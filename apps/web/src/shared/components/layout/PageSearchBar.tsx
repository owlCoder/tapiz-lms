import { useSetAtom } from "jotai";
import { commandPaletteOpenAtom } from "../../../store/commandPaletteAtom";
import { useNamespace } from "../../../i18n/useNamespace";
import { Search } from "../icons";

export function PageSearchBar() {
  const { t } = useNamespace("common");
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <div
      className="sticky top-0 z-20 -mx-6 mb-6 px-6 py-3"
      style={{
        background: "rgba(17, 21, 30, 0.75)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left"
        style={{
          background: "var(--color-ink-400)",
          border: "1px solid var(--color-border-hi)",
          color: "var(--color-txt-3)",
          cursor: "text",
        }}
      >
        <Search size={14} style={{ flexShrink: 0 }} />
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, flex: 1 }}>
          {t("commandPalette.placeholder")}
        </span>
        <kbd
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--color-txt-4)",
            background: "var(--color-ink-300)",
            border: "1px solid var(--color-border)",
            padding: "2px 6px",
            flexShrink: 0,
          }}
        >
          Ctrl+K
        </kbd>
      </button>
    </div>
  );
}
