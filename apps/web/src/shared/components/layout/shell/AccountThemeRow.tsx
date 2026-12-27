import { Monitor, Moon, SegmentedTabs, Sun } from "@tapizlabs/ui";
import type { ThemeMode } from "../../../../contexts/ThemeContext.types";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useTheme } from "../../../hooks/useTheme";

const THEMES: { id: ThemeMode; icon: React.ReactNode }[] = [
  { id: "light", icon: <Sun size={14} /> },
  { id: "dark", icon: <Moon size={14} /> },
  { id: "auto", icon: <Monitor size={14} /> },
];

/** The theme, changed in place: three tabs at the end of its line. */
export function AccountThemeRow() {
  const { t } = useNamespace("common");
  const { themeMode, setThemeMode } = useTheme();

  return (
    <div className="app-account-row" role="group" aria-label={t("theme.label")}>
      <span className="app-nav-icon" aria-hidden="true"><Sun size={16} /></span>
      <span className="truncate">{t("theme.label")}</span>
      <span className="app-account-end">
        <SegmentedTabs
          size="xs"
          buttonClassName="gap-0! px-2.5"
          activeId={themeMode}
          onChange={(id) => setThemeMode(id as ThemeMode)}
          items={THEMES.map(({ id, icon }) => ({ id, icon, label: <span className="sr-only">{t(`theme.${id}`)}</span> }))}
        />
      </span>
    </div>
  );
}
