import * as Icon from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { SlideElement } from "../../../models";
import { TapizColorPicker } from "../TapizColorPicker";
import { RibbonAction, RibbonGroup, ThemePreview } from "./ToolbarPrimitives";

interface AppearanceRibbonProps {
  slideBackground: string;
  selected: SlideElement | null;
  currentThemeId: string;
  suggestedThemes: { id: string }[];
  onSlideBackground: (color: string) => void;
  onAllSlideBackgrounds: (color: string) => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideElement>) => void;
  onOpenTemplates: () => void;
  onApplyTheme: (themeId: string) => void;
}

export function AppearanceRibbon({
  slideBackground,
  selected,
  currentThemeId,
  suggestedThemes,
  onSlideBackground,
  onAllSlideBackgrounds,
  onUpdateElement,
  onOpenTemplates,
  onApplyTheme,
}: AppearanceRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      <RibbonGroup label={t("toolbar.backgroundGroup")}>
        <div className="flex items-center gap-2">
          <TapizColorPicker
            value={slideBackground}
            title={t("inspector.background")}
            onChange={onSlideBackground}
          />
          <span className="text-xs text-txt-3">{t("toolbar.slideBackground")}</span>
          <RibbonAction
            icon={<Icon.Layers size={15} />}
            label={t("toolbar.applyBackgroundToAll")}
            onClick={() => onAllSlideBackgrounds(slideBackground)}
          />
          {selected?.type === "shape" ? (
            <>
              <TapizColorPicker
                value={selected.fill ?? "#7759c2"}
                title={t("inspector.fill")}
                onChange={(fill) => onUpdateElement(selected.id, { fill } as Partial<SlideElement>)}
              />
              <TapizColorPicker
                value={selected.stroke ?? "#171321"}
                title={t("inspector.stroke")}
                onChange={(stroke) => onUpdateElement(selected.id, { stroke } as Partial<SlideElement>)}
              />
            </>
          ) : null}
        </div>
      </RibbonGroup>
      <RibbonGroup label={t("toolbar.themesGroup")} className="slides-ribbon-themes-group">
        <div className="flex items-center gap-1.5">
          <ThemePreview
            themeId={currentThemeId}
            active
            onClick={() => onApplyTheme(currentThemeId)}
          />
          {suggestedThemes.map((theme) => (
            <ThemePreview
              key={theme.id}
              themeId={theme.id}
              active={false}
              onClick={() => onApplyTheme(theme.id)}
            />
          ))}
          <button
            type="button"
            onClick={onOpenTemplates}
            title={t("toolbar.expandThemes")}
            aria-label={t("toolbar.expandThemes")}
            className="slides-theme-expand"
          >
            <Icon.ChevronDown size={15} />
          </button>
        </div>
      </RibbonGroup>
    </>
  );
}
