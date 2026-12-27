import { useTranslation } from "react-i18next";
import { Button, Layers, Palette } from "@tapizlabs/ui";
import { DECK_TEMPLATES } from "../../templates/deckTemplates";
import { TapizColorPicker } from "../toolbar/TapizColorPicker";
import { ThemePreview } from "../toolbar/slide-toolbar/ToolbarPrimitives";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";

interface SlideSectionProps {
  background: string;
  themeId: string | undefined;
  onBackground: (color: string) => void;
  onAllBackgrounds: (color: string) => void;
  onApplyTheme: (themeId: string) => void;
  onOpenThemes: () => void;
}

/** What can be changed while nothing on the slide is selected. */
export function SlideSection({ background, themeId, onBackground, onAllBackgrounds, onApplyTheme, onOpenThemes }: SlideSectionProps) {
  const { t } = useTranslation("slides");
  const current = Math.max(0, DECK_TEMPLATES.findIndex((theme) => theme.id === themeId));
  const offered = [0, 1, 6, 12, 18, 24].map((offset) => DECK_TEMPLATES[(current + offset) % DECK_TEMPLATES.length]!);

  return (
    <>
      <InspectorSection title={t("toolbar.slideBackground")}>
        <div className="flex items-center gap-2">
          <TapizColorPicker value={background} title={t("inspector.background")} onChange={onBackground} />
          <Button variant="ghost" size="sm" icon={<Layers size={14} />} onClick={() => onAllBackgrounds(background)}>{t("toolbar.applyBackgroundToAll")}</Button>
        </div>
      </InspectorSection>
      <InspectorSection title={t("toolbar.themesGroup")}>
        <div className="grid grid-cols-3 gap-2">
          {offered.map((theme, index) => (
            <ThemePreview key={`${theme.id}-${index}`} themeId={theme.id} active={theme.id === themeId} onClick={() => onApplyTheme(theme.id)} />
          ))}
        </div>
        <Button variant="secondary" size="sm" icon={<Palette size={14} />} onClick={onOpenThemes}>{t("workspace.exploreThemes")}</Button>
        <p className="text-xs text-txt-3">{t("toolbar.selectHint")}</p>
      </InspectorSection>
    </>
  );
}
