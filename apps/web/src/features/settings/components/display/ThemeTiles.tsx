import type { ThemeMode } from "../../../../contexts/ThemeContext.types";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useTheme } from "../../../../shared/hooks/useTheme";

/* A drawing of each theme, in that theme's own colors whatever the current one is. */
const LIGHT = { page: "#f4f6f8", card: "#ffffff", ink: "#9aa3af" };
const DARK = { page: "#111418", card: "#1c2127", ink: "#6b7480" };
const LOOKS: { id: ThemeMode; halves: (typeof LIGHT)[] }[] = [
  { id: "light", halves: [LIGHT] },
  { id: "dark", halves: [DARK] },
  { id: "auto", halves: [LIGHT, DARK] },
];

export function ThemeTiles() {
  const { t } = useNamespace("common");
  const { themeMode, setThemeMode } = useTheme();

  return (
    <div role="radiogroup" aria-label={t("theme.label")} className="grid grid-cols-3 gap-2 py-3">
      {LOOKS.map((look) => (
        <button key={look.id} type="button" role="radio" aria-checked={themeMode === look.id} onClick={() => setThemeMode(look.id)} className="group cursor-pointer text-center">
          <span aria-hidden="true" className={`flex h-16 overflow-hidden rounded-lg border-2 ${themeMode === look.id ? "border-(--tapiz-accent)" : "border-(--tapiz-card-border) group-hover:border-txt-3"}`}>
            {look.halves.map((half) => (
              <span key={half.page} className="flex flex-1 flex-col gap-1 p-1.5" style={{ background: half.page }}>
                <span className="h-1.5 w-3/5 rounded-full" style={{ background: half.ink }} />
                <span className="flex-1 rounded-sm" style={{ background: half.card }} />
              </span>
            ))}
          </span>
          <span className={`mt-1 block text-xs ${themeMode === look.id ? "font-bold text-txt-1" : "text-txt-2"}`}>{t(`theme.${look.id}`)}</span>
        </button>
      ))}
    </div>
  );
}
