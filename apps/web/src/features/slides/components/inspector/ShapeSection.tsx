import { useTranslation } from "react-i18next";
import type { ImageElement, LineElement, ShapeElement, SlideElement } from "../../models";
import { TapizColorPicker } from "../toolbar/TapizColorPicker";
import { CompactSlider } from "../toolbar/slide-toolbar/ToolbarPrimitives";
import { Button, Layers } from "@tapizlabs/ui";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";

interface ShapeSectionProps {
  element: ShapeElement | LineElement | ImageElement;
  onColor: (color: string) => void;
  onUpdate: (patch: Partial<SlideElement>) => void;
}

/** Colours, corners and shadow of a shape, line or picture. */
export function ShapeSection({ element, onColor, onUpdate }: ShapeSectionProps) {
  const { t } = useTranslation("slides");
  const shadow = element.type === "line" ? undefined : element.shadow;
  const set = (patch: object) => onUpdate(patch as Partial<SlideElement>);

  return (
    <InspectorSection title={t(`inspector.type.${element.type}`)}>
      {element.type !== "image" && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-txt-2">
          <span className="flex items-center gap-2">
            <TapizColorPicker
              value={element.type === "shape" ? element.fill ?? "#3b7fd4" : element.stroke ?? "#171321"}
              title={t(element.type === "shape" ? "inspector.fill" : "inspector.stroke")}
              onChange={onColor}
            />
            {t(element.type === "shape" ? "inspector.fill" : "inspector.stroke")}
          </span>
          {element.type === "shape" && (
            <span className="flex items-center gap-2">
              <TapizColorPicker value={element.stroke ?? "#171321"} title={t("inspector.stroke")} onChange={(stroke) => set({ stroke })} />
              {t("inspector.stroke")}
            </span>
          )}
        </div>
      )}
      {(element.type === "image" || (element.type === "shape" && element.shape === "rect")) && (
        <CompactSlider
          min={0}
          max={240}
          value={element.cornerRadius ?? 0}
          valueLabel={`${Math.round(element.cornerRadius ?? 0)}px`}
          label={t("inspector.cornerRadius")}
          onChange={(cornerRadius) => set({ cornerRadius })}
        />
      )}
      {element.type !== "line" && (
        <Button
          variant={shadow ? "primary" : "secondary"}
          size="sm"
          icon={<Layers size={14} />}
          aria-pressed={Boolean(shadow)}
          onClick={() => set({ shadow: shadow ? undefined : { color: "#171321", offsetX: 10, offsetY: 12, blur: 0 } })}
        >
          {t("inspector.shadow")}
        </Button>
      )}
      {shadow && (
        <>
          <div className="flex items-center gap-2 text-xs text-txt-2">
            <TapizColorPicker value={shadow.color} title={t("inspector.shadowColor")} onChange={(color) => set({ shadow: { ...shadow, color } })} />
            {t("inspector.shadowColor")}
          </div>
          <CompactSlider min={-40} max={40} value={shadow.offsetX} valueLabel={`${shadow.offsetX}px`} label={t("inspector.shadowX")} onChange={(offsetX) => set({ shadow: { ...shadow, offsetX } })} />
          <CompactSlider min={-40} max={40} value={shadow.offsetY} valueLabel={`${shadow.offsetY}px`} label={t("inspector.shadowY")} onChange={(offsetY) => set({ shadow: { ...shadow, offsetY } })} />
          <CompactSlider min={0} max={40} value={shadow.blur} valueLabel={`${shadow.blur}px`} label={t("inspector.shadowBlur")} onChange={(blur) => set({ shadow: { ...shadow, blur } })} />
        </>
      )}
    </InspectorSection>
  );
}
