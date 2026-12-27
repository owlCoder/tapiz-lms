import { useSetAtom } from "jotai";
import { Search } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { commandPaletteOpenAtom } from "../../../../store/command-palette";

/** Opens the command palette: an icon on narrow screens, a field on wide ones. */
export function SearchButton() {
  const { t } = useNamespace("common");
  const openSearch = useSetAtom(commandPaletteOpenAtom);

  return (
    <button type="button" onClick={() => openSearch(true)} className="app-search-button" aria-label={t("commandPalette.placeholder")}>
      <Search size={16} />
      <span className="app-search-label">{t("sidebar.search")}</span>
      <kbd className="app-search-label">Ctrl K</kbd>
    </button>
  );
}
