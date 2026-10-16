import { Button, LayoutDashboard, Monitor, Moon, Pin, RotateCcw, Rows3, Select, Sun } from "@tapizlabs/ui";
import { useHomeLayout, usePinnedPages } from "../../personalization";
import { useNamespace } from "../../../i18n/useNamespace";
import { useTheme } from "../../../shared/hooks/useTheme";
import { useAccessibility, type DisplayDensity } from "../../../shared/hooks/useAccessibility";
import type { ThemeMode } from "../../../contexts/ThemeContext.types";
import { SettingsPageSection } from "./shared/SettingsPageSection";

function ControlRow({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center">
      <span className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-lg">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-txt-1">{title}</div>
        <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">{description}</p>
      </div>
      <div className="w-full sm:w-60">{children}</div>
    </div>
  );
}

export function AppearanceSection() {
  const { t } = useNamespace("settings");
  const { themeMode, setThemeMode } = useTheme();
  const { density, setDensity } = useAccessibility();
  const home = useHomeLayout();
  const { pins, clear: clearPins } = usePinnedPages();
  const themeIcon =
    themeMode === "light" ? <Sun size={17} /> : themeMode === "dark" ? <Moon size={17} /> : <Monitor size={17} />;

  return (
    <div>
      <SettingsPageSection
        title={t("appearance.preferencesTitle")}
        description={t("appearance.subtitle")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/42 shadow-sm">
          <ControlRow
            icon={themeIcon}
            title={t("appearance.themeTitle")}
            description={t("appearance.themeDesc")}
          >
            <Select
              aria-label={t("appearance.themeTitle")}
              value={themeMode}
              onChange={(event) => setThemeMode(event.target.value as ThemeMode)}
              className="h-11 w-full"
            >
              <option value="light">{t("appearance.light")}</option>
              <option value="dark">{t("appearance.dark")}</option>
              <option value="auto">{t("appearance.auto")}</option>
            </Select>
          </ControlRow>
          <div className="border-t border-border/70">
            <ControlRow
              icon={<Rows3 size={17} />}
              title={t("appearance.densityTitle")}
              description={t("appearance.densityDesc")}
            >
              <Select
                aria-label={t("appearance.densityTitle")}
                value={density}
                onChange={(event) => setDensity(event.target.value as DisplayDensity)}
                className="h-11 w-full"
              >
                <option value="comfortable">{t("appearance.density.comfortable")}</option>
                <option value="compact">{t("appearance.density.compact")}</option>
              </Select>
            </ControlRow>
          </div>
          <div className="border-t border-border/70">
            <ControlRow icon={<LayoutDashboard size={17} />} title={t("appearance.homeTitle")} description={t("appearance.homeDesc")}>
              <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={home.reset} disabled={!home.isCustomized} fullWidth>
                {t("appearance.homeReset")}
              </Button>
            </ControlRow>
          </div>
          <div className="border-t border-border/70">
            <ControlRow icon={<Pin size={17} />} title={t("appearance.pinsTitle")} description={t("appearance.pinsDesc")}>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-xs font-medium text-txt-3">{t("appearance.pinsCount", { count: pins.length })}</span>
                <Button variant="secondary" onClick={clearPins} disabled={pins.length === 0} fullWidth>
                  {t("appearance.pinsClear")}
                </Button>
              </div>
            </ControlRow>
          </div>
        </div>
      </SettingsPageSection>
    </div>
  );
}
