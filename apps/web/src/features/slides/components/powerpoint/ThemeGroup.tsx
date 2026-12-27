import { useTranslation } from "react-i18next";
import { Palette } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { DECK_TEMPLATES } from "../../templates/deckTemplates";
import { DeckThemePreview } from "../browser/DeckThemePreview";

interface ThemeGroupProps {
  themeId: string | undefined;
  onApply: (themeId: string) => void;
  onMore: () => void;
}

const OFFERED = [0, 6, 12].map((index) => DECK_TEMPLATES[index % DECK_TEMPLATES.length]!);

/** The design gallery: a few themes side by side, applied to every slide on click. */
export function ThemeGroup({ themeId, onApply, onMore }: ThemeGroupProps) {
  const { t } = useTranslation("slides");
  // The theme in use is always among the tiles, so the gallery shows what is applied.
  const current = DECK_TEMPLATES.find((theme) => theme.id === themeId);
  const offered = !current || OFFERED.includes(current) ? OFFERED : [current, ...OFFERED.slice(0, 2)];

  return (
    <RibbonGroup label={t("ribbon.design")}>
      {offered.map((theme) => (
        <button
          key={theme.id}
          type="button"
          title={theme.name}
          aria-label={theme.name}
          aria-pressed={theme.id === themeId}
          onClick={() => onApply(theme.id)}
          className={`flex cursor-pointer rounded-lg border-2 p-0.5 ${theme.id === themeId ? "border-(--tapiz-accent)" : "border-transparent hover:border-(--tapiz-card-border)"}`}
        >
          <DeckThemePreview template={theme} className="w-14" />
        </button>
      ))}
      <RibbonButton icon={<Palette size={20} />} label={t("ribbon.allThemes")} onClick={onMore} />
    </RibbonGroup>
  );
}
