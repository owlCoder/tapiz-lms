import {
  useCallback,
  useSyncExternalStore,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from "react";
import { DECK_CANVAS_WIDTH, DECK_CANVAS_HEIGHT } from "@tapizlabs/sdk/contracts";
import type { DeckDraft } from "../../hooks";
import type { ShapeKind, SlideElement } from "../../models";
import { newId } from "../../models/geometry";
import { applyThemeToSlides, createTemplateDeck } from "../../templates/deckTemplates";
import { docFromText, textFormattingOf } from "./textElementFormat";

export type ElementAlign = "left" | "centerX" | "right" | "top" | "centerY" | "bottom";

interface UseDeckElementOperationsOptions {
  draftRef: MutableRefObject<DeckDraft>;
  activeIndex: number;
  commit: (next: DeckDraft, coalesceKey?: string) => void;
  mutateSlides: (fn: (slides: DeckDraft["slides"]["slides"]) => DeckDraft["slides"]["slides"], coalesceKey?: string) => void;
  setActiveIndex: Dispatch<SetStateAction<number>>;
  setSelectedId: (id: string | null) => void;
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  selectedElements: SlideElement[];
}

const DEFAULT_TEXT_SIZE = { w: 800, h: 200 };
const DEFAULT_SHAPE_SIZE = { w: 320, h: 240 };

let elementClipboard: SlideElement[] = [];
const elementClipboardListeners = new Set<() => void>();

function notifyElementClipboard() {
  for (const listener of elementClipboardListeners) listener();
}

export function useElementClipboard(): boolean {
  return useSyncExternalStore(
    (listener) => {
      elementClipboardListeners.add(listener);
      return () => elementClipboardListeners.delete(listener);
    },
    () => elementClipboard.length > 0,
    () => elementClipboard.length > 0,
  );
}

function nextZ(slide: { elements: SlideElement[] }): number {
  return slide.elements.reduce((max, e) => Math.max(max, e.z), -1) + 1;
}

function contrastingText(slide: { background?: { type: string; color?: string } }): string {
  const color = slide.background?.type === "color" ? slide.background.color ?? "#ffffff" : "#ffffff";
  const hex = color.replace("#", "");
  const normalized = hex.length === 3 ? hex.split("").map((value) => value + value).join("") : hex;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 145 ? "#171321" : "#ffffff";
}

export function useDeckElementOperations({
  draftRef,
  activeIndex,
  commit,
  mutateSlides,
  setActiveIndex,
  setSelectedId,
  selectedIds,
  setSelectedIds,
  selectedElements,
}: UseDeckElementOperationsOptions) {
  const addElement = useCallback((element: SlideElement) => {
    mutateSlides((s) => s.map((slide, i) =>
      i === activeIndex ? { ...slide, elements: [...slide.elements, element] } : slide));
    setSelectedId(element.id);
  }, [activeIndex, mutateSlides, setSelectedId]);

  const addText = useCallback((text = "") => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    const fontFamily = draftRef.current.deckConfig.fontFamily ?? "Arial";
    addElement({
      id: newId("e"), type: "text",
      x: 200, y: 300, ...DEFAULT_TEXT_SIZE, rotation: 0, z: nextZ(slide),
      content: {
        type: "doc",
        content: [{
          type: "paragraph",
          content: text ? [{
            type: "text",
            text,
            marks: [{
              type: "textStyle",
                attrs: { color: contrastingText(slide), fontSize: "1.5rem", fontFamily },
            }],
          }] : [],
        }],
      },
    } as SlideElement);
  }, [activeIndex, addElement, draftRef]);

  const addShape = useCallback((shape: ShapeKind) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    addElement({
      id: newId("e"), type: "shape", shape,
      x: 400, y: 400, ...DEFAULT_SHAPE_SIZE, rotation: 0, z: nextZ(slide),
      fill: draftRef.current.deckConfig.accentColor ?? "#7759c2",
    } as SlideElement);
  }, [activeIndex, addElement, draftRef]);

  const addImage = useCallback((fileId: string, intrinsic?: { width: number | null; height: number | null }) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;

    const maxW = DECK_CANVAS_WIDTH / 2;
    const maxH = DECK_CANVAS_HEIGHT / 2;
    let w = maxW;
    let h = maxH;
    if (intrinsic?.width && intrinsic?.height) {
      const scale = Math.min(maxW / intrinsic.width, maxH / intrinsic.height);
      w = Math.round(intrinsic.width * scale);
      h = Math.round(intrinsic.height * scale);
    }

    addElement({
      id: newId("e"), type: "image", fileId,
      x: Math.round((DECK_CANVAS_WIDTH - w) / 2),
      y: Math.round((DECK_CANVAS_HEIGHT - h) / 2),
      w, h, rotation: 0, z: nextZ(slide), fit: "contain",
    } as SlideElement);
  }, [activeIndex, addElement, draftRef]);

  const addLine = useCallback((endArrow = false) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    addElement({
      id: newId("e"), type: "line",
      x: 400, y: 500, w: 600, h: 40, rotation: 0, z: nextZ(slide),
      stroke: contrastingText(slide), strokeWidth: 4, endArrow,
    } as SlideElement);
  }, [activeIndex, addElement, draftRef]);

  const addTable = useCallback((rows: number, columns: number) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;

    const w = Math.min(DECK_CANVAS_WIDTH - 240, Math.max(600, columns * 320));
    const h = Math.min(DECK_CANVAS_HEIGHT - 240, Math.max(240, rows * 110));

    addElement({
      id: newId("e"), type: "table", rows, columns,
      cells: Array.from({ length: rows * columns }, () => ({
        content: { type: "doc" as const, content: [{ type: "paragraph" }] },
      })),
      columnWidths: Array.from({ length: columns }, () => 1),
      headerRow: true,
      x: Math.round((DECK_CANVAS_WIDTH - w) / 2),
      y: Math.round((DECK_CANVAS_HEIGHT - h) / 2),
      w, h, rotation: 0, z: nextZ(slide),
      borderColor: "#d1d0d3", borderWidth: 2, cellPadding: 12,
    } as SlideElement);
  }, [activeIndex, addElement, draftRef]);

  const setTableCellText = useCallback((elementId: string, index: number, text: string) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          if (e.id !== elementId || e.type !== "table") return e;
          if (index < 0 || index >= e.cells.length) return e;
          const cells = e.cells.map((cell, cellIndex) => (
            cellIndex === index
              ? {
                ...cell,
                content: {
                  type: "doc" as const,
                  content: [text
                    ? { type: "paragraph", content: [{ type: "text", text }] }
                    : { type: "paragraph" }],
                },
              }
              : cell
          ));
          return { ...e, cells } as SlideElement;
        }),
      })),
      `table-cell:${activeIndex}:${elementId}:${index}`,
    );
  }, [activeIndex, mutateSlides]);

  const setElementText = useCallback((
    slideIndex: number,
    elementId: string,
    text: string,
    cellIndex?: number,
  ) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== slideIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          if (e.id !== elementId || e.locked) return e;
          if (e.type === "text") {
            return { ...e, content: docFromText(text, textFormattingOf(e)) } as SlideElement;
          }
          if (e.type === "table" && cellIndex !== undefined
            && cellIndex >= 0 && cellIndex < e.cells.length) {
            const cells = e.cells.map((cell, index) => (
              index === cellIndex
                ? {
                  ...cell,
                  content: {
                    type: "doc" as const,
                    content: [text
                      ? { type: "paragraph", content: [{ type: "text", text }] }
                      : { type: "paragraph" }],
                  },
                }
                : cell
            ));
            return { ...e, cells } as SlideElement;
          }
          return e;
        }),
      })),
      `replace:${slideIndex}:${elementId}:${cellIndex ?? "-"}`,
    );
  }, [mutateSlides]);

  const updateElement = useCallback((elementId: string, patch: Partial<SlideElement>) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => (e.id === elementId ? { ...e, ...patch } as SlideElement : e)),
      })),
      `element:${activeIndex}:${elementId}`,
    );
  }, [activeIndex, mutateSlides]);

  const deleteElement = useCallback((elementId: string) => {
    mutateSlides((s) => s.map((slide, i) => (i !== activeIndex ? slide : {
      ...slide, elements: slide.elements.filter((e) => e.id !== elementId),
    })));
    setSelectedId(null);
  }, [activeIndex, mutateSlides, setSelectedId]);

  const reorderElement = useCallback((elementId: string, direction: "front" | "back") => {
    mutateSlides((s) => s.map((slide, i) => {
      if (i !== activeIndex) return slide;
      const zs = slide.elements.map((e) => e.z);
      const target = direction === "front" ? Math.max(...zs) + 1 : Math.min(...zs) - 1;
      return {
        ...slide,
        elements: slide.elements.map((e) => (e.id === elementId ? { ...e, z: target } : e)),
      };
    }));
  }, [activeIndex, mutateSlides]);

  const duplicateElement = useCallback((elementId: string) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    const source = slide?.elements.find((e) => e.id === elementId);
    if (!slide || !source) return;
    addElement({ ...source, id: newId("e"), x: source.x + 40, y: source.y + 40, z: nextZ(slide) });
  }, [activeIndex, addElement, draftRef]);

  const copySelectedElements = useCallback(() => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide || selectedIds.length === 0) return;
    const picked = slide.elements.filter((e) => selectedIds.includes(e.id));
    if (!picked.length) return;
    elementClipboard = picked.map((e) => structuredClone(e));
    notifyElementClipboard();
  }, [activeIndex, draftRef, selectedIds]);

  const pasteElements = useCallback(() => {
    if (!elementClipboard.length) return;
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    const baseZ = nextZ(slide);
    const pasted = elementClipboard.map((element, i) => ({
      ...structuredClone(element),
      id: newId("e"),
      x: element.x + 40,
      y: element.y + 40,
      z: baseZ + i,
    }));
    mutateSlides((s) => s.map((item, i) =>
      i === activeIndex ? { ...item, elements: [...item.elements, ...pasted] } : item));
    setSelectedIds(pasted.map((e) => e.id));
  }, [activeIndex, draftRef, mutateSlides, setSelectedIds]);

  const applyTemplate = useCallback((templateId: string, replaceSlides: boolean) => {
    const current = draftRef.current;
    const themed = replaceSlides
      ? createTemplateDeck(templateId)
      : applyThemeToSlides(current.slides.slides, templateId);
    commit({
      slides: { ...current.slides, slides: themed.slides },
      deckConfig: themed.deckConfig,
    });
    if (replaceSlides) {
      setActiveIndex(0);
      setSelectedId(null);
    }
  }, [commit, draftRef, setActiveIndex, setSelectedId]);

  const deleteSelectedElements = useCallback(() => {
    if (!selectedIds.length) return;
    const removing = new Set(selectedIds);
    mutateSlides((s) => s.map((slide, i) => (i !== activeIndex ? slide : {
      ...slide, elements: slide.elements.filter((e) => !removing.has(e.id)),
    })));
    setSelectedIds([]);
  }, [activeIndex, mutateSlides, selectedIds, setSelectedIds]);

  const cutSelectedElements = useCallback(() => {
    copySelectedElements();
    deleteSelectedElements();
  }, [copySelectedElements, deleteSelectedElements]);

  const moveSelectedElements = useCallback((dx: number, dy: number) => {
    if (!selectedIds.length) return;
    const moving = new Set(selectedIds);
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => (
          moving.has(e.id) ? { ...e, x: e.x + dx, y: e.y + dy } as SlideElement : e
        )),
      })),
      `move-many:${activeIndex}`,
    );
  }, [activeIndex, mutateSlides, selectedIds]);

  const alignSelectedElements = useCallback((edge: ElementAlign) => {
    const targets = selectedElements.filter((e) => !e.locked);
    if (!targets.length) return;

    const useCanvas = selectedElements.length < 2;
    const minX = useCanvas ? 0 : Math.min(...selectedElements.map((e) => e.x));
    const minY = useCanvas ? 0 : Math.min(...selectedElements.map((e) => e.y));
    const maxX = useCanvas ? DECK_CANVAS_WIDTH : Math.max(...selectedElements.map((e) => e.x + e.w));
    const maxY = useCanvas ? DECK_CANVAS_HEIGHT : Math.max(...selectedElements.map((e) => e.y + e.h));

    const moved = new Map<string, { x?: number; y?: number }>();
    for (const e of targets) {
      switch (edge) {
        case "left":    moved.set(e.id, { x: Math.round(minX) }); break;
        case "right":   moved.set(e.id, { x: Math.round(maxX - e.w) }); break;
        case "centerX": moved.set(e.id, { x: Math.round((minX + maxX - e.w) / 2) }); break;
        case "top":     moved.set(e.id, { y: Math.round(minY) }); break;
        case "bottom":  moved.set(e.id, { y: Math.round(maxY - e.h) }); break;
        case "centerY": moved.set(e.id, { y: Math.round((minY + maxY - e.h) / 2) }); break;
      }
    }

    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          const patch = moved.get(e.id);
          return patch ? { ...e, ...patch } as SlideElement : e;
        }),
      })),
      `align:${edge}:${activeIndex}`,
    );
  }, [activeIndex, mutateSlides, selectedElements]);

  const distributeSelectedElements = useCallback((axis: "horizontal" | "vertical") => {
    if (selectedElements.length < 3) return;
    const horizontal = axis === "horizontal";
    const ordered = [...selectedElements].sort((a, b) => (horizontal ? a.x - b.x : a.y - b.y));

    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    const span = horizontal
      ? (last.x + last.w) - first.x
      : (last.y + last.h) - first.y;
    const totalSize = ordered.reduce((sum, e) => sum + (horizontal ? e.w : e.h), 0);
    const gap = (span - totalSize) / (ordered.length - 1);

    const moved = new Map<string, { x?: number; y?: number }>();
    let cursor = horizontal ? first.x : first.y;
    for (const e of ordered) {
      if (e.id !== first.id && e.id !== last.id && !e.locked) {
        moved.set(e.id, horizontal ? { x: Math.round(cursor) } : { y: Math.round(cursor) });
      }
      cursor += (horizontal ? e.w : e.h) + gap;
    }
    if (!moved.size) return;

    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          const patch = moved.get(e.id);
          return patch ? { ...e, ...patch } as SlideElement : e;
        }),
      })),
      `distribute:${axis}:${activeIndex}`,
    );
  }, [activeIndex, mutateSlides, selectedElements]);

  return {
    addText, addShape, addImage, addLine, addTable,
    setTableCellText, setElementText, updateElement, deleteElement, reorderElement, duplicateElement,
    copySelectedElements, pasteElements, applyTemplate,
    deleteSelectedElements, cutSelectedElements, moveSelectedElements,
    alignSelectedElements, distributeSelectedElements,
  };
}
