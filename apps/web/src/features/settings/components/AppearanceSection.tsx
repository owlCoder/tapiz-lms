// Settings section for appearance: light/dark theme mode and predefined skins.
import { useNamespace } from "../../../i18n/useNamespace";
import { Check, Moon, Sun, Monitor, TAPIZ_SKINS } from "@tapizlabs/ui";
import type { TapizSkin } from "@tapizlabs/ui";
import { useTheme } from "../../../shared/hooks/useTheme";
import type { Theme } from "../../../contexts/ThemeContext.types";
import { SettingsCard } from "./shared/SettingsCard";

function ThemeModeTile({
  label,
  icon,
  selected,
  onSelect,
}: {
  label: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all ${
        selected
          ? "border-primary-300/40 bg-primary-300/10 text-primary-300 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-primary-300)_5%,transparent)]"
          : "border-border/55 bg-ink-100/48 text-txt-3 hover:border-primary-300/28 hover:bg-ink-300/60"
      }`}
    >
      <span className="flex items-center justify-center">{icon}</span>
      <span className={`text-xs-plus font-semibold ${selected ? "text-primary-300" : "text-txt-2"}`}>
        {label}
      </span>
    </button>
  );
}

function SkinTile({
  skin,
  theme,
  label,
  selected,
  onSelect,
}: {
  skin: TapizSkin;
  theme: Theme;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const preview = skin.preview[theme];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex min-h-16 items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
        selected
          ? "border-primary-300/40 bg-primary-300/10"
          : "border-border/55 bg-ink-100/48 hover:border-primary-300/28 hover:bg-ink-300/60"
      }`}
    >
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border/60"
        style={{ background: preview.surface }}
      >
        <span className="flex items-center gap-0.5">
          <span className="h-3 w-1.5 rounded-full" style={{ background: preview.accent }} />
          <span className="h-3 w-1.5 rounded-full" style={{ background: preview.signal }} />
        </span>
      </span>
      <span className="min-w-0 flex-1 font-display text-sm font-semibold text-txt-1">
        {label}
      </span>
      {selected && (
        <span className="shrink-0 text-primary-300">
          <Check size={16} />
        </span>
      )}
    </button>
  );
}

export function AppearanceSection() {
  const { t } = useNamespace("settings");
  const { theme, themeMode, setThemeMode, skin, setSkin } = useTheme();

  return (
    <div className="space-y-4">
      <SettingsCard>
        <h3 className="mb-1 font-display text-sm-plus font-bold text-txt-1">
          {t("appearance.themeTitle")}
        </h3>
        <p className="mb-3 text-xs-plus leading-snug text-txt-3">
          {t("appearance.themeDesc")}
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          <ThemeModeTile
            label={t("appearance.light")}
            icon={<Sun size={20} />}
            selected={themeMode === "light"}
            onSelect={() => setThemeMode("light")}
          />
          <ThemeModeTile
            label={t("appearance.dark")}
            icon={<Moon size={20} />}
            selected={themeMode === "dark"}
            onSelect={() => setThemeMode("dark")}
          />
          <ThemeModeTile
            label={t("appearance.auto")}
            icon={<Monitor size={20} />}
            selected={themeMode === "auto"}
            onSelect={() => setThemeMode("auto")}
          />
        </div>
      </SettingsCard>

      <SettingsCard>
        <h3 className="mb-1 font-display text-sm-plus font-bold text-txt-1">
          {t("appearance.skinTitle")}
        </h3>
        <p className="mb-3 text-xs-plus leading-snug text-txt-3">
          {t("appearance.skinDesc")}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TAPIZ_SKINS.map((s) => (
            <SkinTile
              key={s.id}
              skin={s}
              theme={theme}
              label={t(`appearance.skins.${s.id}`)}
              selected={skin === s.id}
              onSelect={() => setSkin(s.id)}
            />
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}
