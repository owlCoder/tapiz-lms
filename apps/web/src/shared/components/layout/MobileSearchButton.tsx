import { useSetAtom } from "jotai";
import { Search } from "@tapizlabs/ui";
import { commandPaletteOpenAtom } from "../../../store/command-palette";
import { useNamespace } from "../../../i18n/useNamespace";

export function MobileSearchButton() {
  const { t } = useNamespace("common");
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t("commandPalette.placeholder")}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-200 hover:text-txt-1"
    >
      <Search size={17} />
    </button>
  );
}
