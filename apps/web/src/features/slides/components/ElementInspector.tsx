import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { Slide, SlideElement, TextElement, ShapeElement, LineElement } from "../models";

interface ElementInspectorProps {
  slide: Slide | null;
  selected: SlideElement | null;
  editable: boolean;
  onUpdate: (elementId: string, patch: Partial<SlideElement>) => void;
  onSlideBackground: (color: string) => void;
  onSlideNotes: (notes: string) => void;
}

/** Plain-text extraction/injection for a text element's Tiptap doc. */
function textOf(element: TextElement): string {
  const paragraphs = Array.isArray(element.content?.content) ? element.content.content : [];
  return paragraphs
    .map((p) => {
      const node = p as { content?: { text?: string }[] };
      return (node.content ?? []).map((c) => c.text ?? "").join("");
    })
    .join("\n");
}

interface TextFormatting {
  color: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  align: "left" | "center" | "right";
}

const DEFAULT_TEXT_FORMATTING: TextFormatting = {
  color: "#171321",
  fontSize: 24,
  fontFamily: "Arial",
  bold: false,
  align: "left",
};

function textFormattingOf(element: TextElement): TextFormatting {
  const paragraphs = Array.isArray(element.content?.content) ? element.content.content : [];
  const paragraph = paragraphs[0] as {
    attrs?: { textAlign?: TextFormatting["align"] };
    content?: Array<{ marks?: Array<{ type?: string; attrs?: Record<string, unknown> }> }>;
  } | undefined;
  const marks = paragraph?.content?.[0]?.marks ?? [];
  const style = marks.find((mark) => mark.type === "textStyle")?.attrs;
  return {
    color: typeof style?.color === "string" ? style.color : DEFAULT_TEXT_FORMATTING.color,
    fontSize: typeof style?.fontSize === "string"
      ? Number.parseInt(style.fontSize, 10) || DEFAULT_TEXT_FORMATTING.fontSize
      : DEFAULT_TEXT_FORMATTING.fontSize,
    fontFamily: typeof style?.fontFamily === "string"
      ? style.fontFamily
      : DEFAULT_TEXT_FORMATTING.fontFamily,
    bold: marks.some((mark) => mark.type === "bold"),
    align: paragraph?.attrs?.textAlign ?? "left",
  };
}

function docFromText(text: string, formatting: TextFormatting): TextElement["content"] {
  const marks = [
    ...(formatting.bold ? [{ type: "bold" }] : []),
    {
      type: "textStyle",
      attrs: {
        color: formatting.color,
        fontSize: `${formatting.fontSize}px`,
        fontFamily: formatting.fontFamily,
      },
    },
  ];
  return {
    type: "doc",
    content: text.split("\n").map((line) => ({
      type: "paragraph",
      attrs: { textAlign: formatting.align },
      content: line ? [{ type: "text", text: line, marks }] : [],
    })),
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-txt-3">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-md border border-border bg-ink-300/40 px-2 py-1.5 text-sm text-txt-1 outline-none focus:border-primary-300";

/**
 * Right-hand properties panel. Text editing is a plain textarea rather than an inline rich-text
 * surface: the canvas already owns pointer interaction for move/resize, and putting a caret on the
 * same surface would fight it. Rich marks stay a later addition — the model already carries them.
 */
export function ElementInspector({
  slide, selected, editable, onUpdate, onSlideBackground, onSlideNotes,
}: ElementInspectorProps) {
  const { t } = useTranslation("slides");
  const [textValue, setTextValue] = useState("");

  useEffect(() => {
    setTextValue(selected?.type === "text" ? textOf(selected) : ""); // eslint-disable-line react-hooks/set-state-in-effect
  }, [selected]);

  const background = slide?.background?.type === "color" ? slide.background.color : "#ffffff";
  const textFormatting = selected?.type === "text"
    ? textFormattingOf(selected)
    : DEFAULT_TEXT_FORMATTING;
  const updateTextFormatting = (patch: Partial<TextFormatting>) => {
    if (!selected || selected.type !== "text") return;
    onUpdate(selected.id, {
      content: docFromText(textValue, { ...textFormatting, ...patch }),
    } as Partial<SlideElement>);
  };

  return (
    <div className="flex h-full w-[264px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-border/60 bg-ink-200/55 px-4 py-4">
      {!selected ? (
        <>
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300">
              <Icon.SlidersHorizontal size={15} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-txt-1">{t("inspector.slideTitle")}</span>
              <span className="block text-2xs text-txt-4">{t("inspector.slideHint")}</span>
            </span>
          </div>
          <Field label={t("inspector.background")}>
            <input
              type="color"
              value={background}
              disabled={!editable}
              onChange={(e) => onSlideBackground(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent"
            />
          </Field>
          <Field label={t("inspector.notes")}>
            <textarea
              rows={6}
              value={slide?.notes ?? ""}
              disabled={!editable}
              onChange={(e) => onSlideNotes(e.target.value)}
              placeholder={t("inspector.notesPlaceholder")}
              className={inputClass}
            />
          </Field>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300">
              {selected.type === "text" ? <Icon.Type size={15} /> : <Icon.SlidersHorizontal size={15} />}
            </span>
            <span>
              <span className="block text-sm font-semibold text-txt-1">
                {t(`inspector.type.${selected.type}`)}
              </span>
              <span className="block text-2xs text-txt-4">{t("inspector.elementHint")}</span>
            </span>
          </div>

          {selected.type === "text" ? (
            <>
              <Field label={t("inspector.text")}>
                <textarea
                  rows={5}
                  value={textValue}
                  disabled={!editable}
                  onChange={(e) => {
                    setTextValue(e.target.value);
                    onUpdate(selected.id, {
                      content: docFromText(e.target.value, textFormatting),
                    } as Partial<SlideElement>);
                  }}
                  className={inputClass}
                />
              </Field>
              <div className="grid grid-cols-[1fr_72px] gap-2">
                <Field label={t("inspector.font")}>
                  <select
                    value={textFormatting.fontFamily}
                    disabled={!editable}
                    onChange={(event) => updateTextFormatting({ fontFamily: event.target.value })}
                    className={inputClass}
                  >
                    {["Arial", "Georgia", "Times New Roman", "Courier New", "DejaVu Sans"].map((font) => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                </Field>
                <Field label={t("inspector.fontSize")}>
                  <input
                    type="number"
                    min={8}
                    max={48}
                    value={textFormatting.fontSize}
                    disabled={!editable}
                    onChange={(event) => updateTextFormatting({
                      fontSize: Math.max(8, Math.min(48, Number(event.target.value))),
                    })}
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-[44px_1fr] gap-2">
                <input
                  type="color"
                  value={textFormatting.color}
                  disabled={!editable}
                  onChange={(event) => updateTextFormatting({ color: event.target.value })}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-border bg-transparent"
                  aria-label={t("inspector.textColor")}
                />
                <div className="flex overflow-hidden rounded-lg border border-border bg-ink-300/40">
                  <button
                    type="button"
                    onClick={() => updateTextFormatting({ bold: !textFormatting.bold })}
                    className={`flex flex-1 items-center justify-center text-sm font-bold ${
                      textFormatting.bold ? "bg-primary-300/15 text-primary-300" : "text-txt-3 hover:text-txt-1"
                    }`}
                    aria-label={t("inspector.bold")}
                  >
                    B
                  </button>
                  {(["left", "center", "right"] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() => updateTextFormatting({ align })}
                      className={`flex flex-1 items-center justify-center text-xs ${
                        textFormatting.align === align
                          ? "bg-primary-300/15 text-primary-300"
                          : "text-txt-3 hover:text-txt-1"
                      }`}
                      aria-label={t(`inspector.align.${align}`)}
                    >
                      {align === "left" ? "≡" : align === "center" ? "≣" : "≡"}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {selected.type === "shape" ? (
            <Field label={t("inspector.fill")}>
              <input
                type="color"
                value={(selected as ShapeElement).fill ?? "#7759c2"}
                disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { fill: e.target.value } as Partial<SlideElement>)}
                className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent"
              />
            </Field>
          ) : null}

          {selected.type === "line" ? (
            <Field label={t("inspector.stroke")}>
              <input
                type="color"
                value={(selected as LineElement).stroke ?? "#171321"}
                disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { stroke: e.target.value } as Partial<SlideElement>)}
                className="h-9 w-full cursor-pointer rounded-md border border-border bg-transparent"
              />
            </Field>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <Field label="X">
              <input
                type="number" value={Math.round(selected.x)} disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { x: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Y">
              <input
                type="number" value={Math.round(selected.y)} disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { y: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label={t("inspector.width")}>
              <input
                type="number" value={Math.round(selected.w)} disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { w: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label={t("inspector.height")}>
              <input
                type="number" value={Math.round(selected.h)} disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { h: Number(e.target.value) })}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label={t("inspector.rotation")}>
            <input
              type="range" min={0} max={360} value={selected.rotation} disabled={!editable}
              onChange={(e) => onUpdate(selected.id, { rotation: Number(e.target.value) })}
              className="w-full"
            />
          </Field>

          <Field label={t("inspector.opacity")}>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round((selected.opacity ?? 1) * 100)}
                disabled={!editable}
                onChange={(e) => onUpdate(selected.id, { opacity: Number(e.target.value) / 100 })}
                className="min-w-0 flex-1"
              />
              <span className="w-9 text-right text-xs tabular-nums text-txt-3">
                {Math.round((selected.opacity ?? 1) * 100)}%
              </span>
            </div>
          </Field>
        </>
      )}
    </div>
  );
}
