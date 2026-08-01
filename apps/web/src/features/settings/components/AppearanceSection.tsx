import { Monitor, Moon, Palette, Select, Sun, TAPIZ_SKINS } from "@tapizlabs/ui";
import type { TapizSkinId } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useTheme } from "../../../shared/hooks/useTheme";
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
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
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
  const { theme, themeMode, setThemeMode, skin, setSkin } = useTheme();
  const selectedSkin = TAPIZ_SKINS.find((item) => item.id === skin) ?? TAPIZ_SKINS[0];
  const preview = selectedSkin.preview[theme];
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
              icon={<Palette size={17} />}
              title={t("appearance.skinTitle")}
              description={t("appearance.skinDesc")}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center gap-1 rounded-lg border border-border-hi"
                  style={{ background: preview.surface }}
                  aria-hidden="true"
                >
                  <span className="h-4 w-1.5 rounded-full" style={{ background: preview.accent }} />
                  <span className="h-4 w-1.5 rounded-full" style={{ background: preview.signal }} />
                </span>
                <Select
                  aria-label={t("appearance.skinTitle")}
                  value={skin}
                  onChange={(event) => setSkin(event.target.value as TapizSkinId)}
                  className="h-11 min-w-0 flex-1"
                >
                  {TAPIZ_SKINS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t(`appearance.skins.${item.id}`)}
                    </option>
                  ))}
                </Select>
              </div>
            </ControlRow>
          </div>
        </div>
      </SettingsPageSection>
    </div>
  );
}
