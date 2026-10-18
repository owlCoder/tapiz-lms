import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { Select } from "@tapizlabs/ui";
import {
  DECK_TEMPLATE_CATEGORIES,
  DECK_TEMPLATES,
  getTemplateSlideCount,
  type DeckTemplate,
  type DeckTemplateCategory,
} from "../../templates/deckTemplates";

interface TemplateGalleryProps {
  open: boolean;
  mode: "create" | "apply";
  busy?: boolean;
  onClose: () => void;
  onCreate?: (title: string, templateId: string, subjectId: number) => Promise<void>;
  onApply?: (templateId: string, replaceSlides: boolean) => void;
  /**
   * Subjects a new deck may belong to. Offered as a picker in `create` mode so the deck is filed
   * deliberately; without it a create started outside the tree silently lands in the first subject.
   */
  subjects?: { id: number; name: string; academicYear?: string }[];
  /** Subject preselected in the picker, when the create started from a known place in the tree. */
  defaultSubjectId?: number | null;
}

const CATEGORY_KEY: Record<"Sve" | DeckTemplateCategory, string> = {
  Sve: "all",
  Istaknuto: "featured",
  Obrazovanje: "education",
  Minimalno: "minimal",
  Kreativno: "creative",
  Poslovno: "business",
  Tehnologija: "technology",
  Urađeno: "completed",
};

function ThemePreview({ template, large = false }: { template: DeckTemplate; large?: boolean }) {
  const p = template.palette;
  return (
    <div
      className={`relative aspect-video overflow-hidden ${large ? "rounded-2xl" : "rounded-lg"}`}
      style={{ background: p.background, color: p.ink }}
    >
      <div
        className="absolute inset-[5%] border"
        style={{ borderColor: `${p.ink}35` }}
      />
      <div
        className="absolute left-[8%] top-[13%] h-[7%] w-[30%]"
        style={{ background: p.accent }}
      />
      <div
        className="absolute left-[8%] top-[29%] h-[10%] w-[58%]"
        style={{ background: p.ink }}
      />
      <div
        className="absolute left-[8%] top-[44%] h-[5%] w-[42%]"
        style={{ background: p.muted }}
      />
      <div
        className="absolute bottom-[15%] left-[8%] h-[24%] w-[23%] border"
        style={{ background: p.surface, borderColor: `${p.ink}55` }}
      />
      <div
        className="absolute bottom-[15%] left-[34%] h-[24%] w-[23%] border"
        style={{ background: p.soft, borderColor: `${p.ink}55` }}
      />
      <div
        className="absolute bottom-[14%] right-[9%] aspect-square w-[25%] rounded-full border"
        style={{ background: p.secondary, borderColor: p.ink }}
      />
      <div
        className="absolute bottom-[21%] right-[15%] aspect-square w-[13%] rounded-full"
        style={{ background: p.accent }}
      />
    </div>
  );
}

function TemplateCard({
  template,
  selected,
  categoryLabel,
  onSelect,
}: {
  template: DeckTemplate;
  selected: boolean;
  categoryLabel: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group min-w-0 rounded-xl border p-2 text-left transition ${
        selected
          ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) ring-2 ring-(--tapiz-selected-border)"
          : "border-border/60 bg-ink-200/55 hover:-translate-y-0.5 hover:border-border-hi hover:bg-ink-200"
      }`}
      aria-pressed={selected}
    >
      <ThemePreview template={template} />
      <span className="mt-2 flex items-center gap-2 px-0.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-txt-1">{template.name}</span>
          <span className="block truncate text-2xs text-txt-4">{categoryLabel}</span>
        </span>
        {selected ? (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--tapiz-selected) text-(--tapiz-selected-fg)">
            <Icon.Check size={12} />
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function TemplateGallery({
  open,
  mode,
  busy = false,
  onClose,
  onCreate,
  onApply,
  subjects = [],
  defaultSubjectId = null,
}: TemplateGalleryProps) {
  const { t } = useTranslation("slides");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Sve" | DeckTemplateCategory>("Sve");
  const [selectedId, setSelectedId] = useState("mint-signal");
  const [title, setTitle] = useState(() => t("templateGallery.defaultTitle"));
  const [mounted, setMounted] = useState(open);
  const [subjectId, setSubjectId] = useState<number | null>(defaultSubjectId ?? subjects[0]?.id ?? null);

  const visibleTemplates = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return DECK_TEMPLATES.filter((template) => {
      const categoryMatch = category === "Sve"
        || template.category === category
        || (category === "Istaknuto" && template.featured);
      const queryMatch = !normalized
        || template.name.toLocaleLowerCase().includes(normalized)
        || t(`templateGallery.categories.${CATEGORY_KEY[template.category]}`).toLocaleLowerCase().includes(normalized)
        || t(`templateGallery.categoryDescriptions.${CATEGORY_KEY[template.category]}`).toLocaleLowerCase().includes(normalized);
      return categoryMatch && queryMatch;
    });
  }, [category, query, t]);

  const selected = DECK_TEMPLATES.find((template) => template.id === selectedId) ?? DECK_TEMPLATES[0];
  const starterSlideCount = getTemplateSlideCount(selected.id);

  useEffect(() => {
    if (open) setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [open]);

  /* Re-seed the picker each time the dialog opens: the target depends on where the create started. */
  useEffect(() => {
    if (!open) return;
    setSubjectId(defaultSubjectId ?? subjects[0]?.id ?? null); // eslint-disable-line react-hooks/set-state-in-effect
  }, [open, defaultSubjectId, subjects]);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, mounted, onClose, open]);

  if (!mounted) return null;

  const submitCreate = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle || !onCreate || busy || subjectId == null) return;
    await onCreate(cleanTitle, selected.id, subjectId);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "create" ? t("templateGallery.createAria") : t("templateGallery.applyAria")}
      data-state={open ? "open" : "closed"}
      className="deck-template-overlay fixed inset-0 z-[9997] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (open && event.target === event.currentTarget) onClose();
      }}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && !open) setMounted(false);
      }}
    >
      <div
        data-state={open ? "open" : "closed"}
        className="deck-template-dialog flex h-[min(920px,92svh)] min-h-0 w-[min(1680px,96vw)] overflow-hidden rounded-3xl border border-border-hi/70 bg-ink-100 shadow-2xl"
      >
        <aside className="flex w-[340px] shrink-0 flex-col border-r border-border/60 bg-ink-200/70 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-2xs font-bold uppercase tracking-[0.16em] text-primary-300">
                Tapiz Decks
              </div>
              <h2 className="mt-1 text-xl font-semibold text-txt-1">
                {mode === "create" ? t("templateGallery.createTitle") : t("templateGallery.applyTitle")}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-txt-3 hover:bg-ink-300 hover:text-txt-1"
              aria-label={t("templateGallery.close")}
            >
              <Icon.X size={18} />
            </button>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-border/60 bg-ink-100 p-2 shadow-sm">
            <ThemePreview template={selected} large />
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-txt-1">{selected.name}</h3>
              {selected.featured ? (
                <span className="rounded-full bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-2xs font-semibold text-txt-2">
                  {t("templateGallery.featured")}
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-xs leading-5 text-txt-3">
              {t(`templateGallery.categoryDescriptions.${CATEGORY_KEY[selected.category]}`)}
            </p>
            <div className="mt-4 flex gap-2">
              {Object.values(selected.palette).slice(0, 6).map((color, index) => (
                <span
                  key={`${color}-${index}`}
                  className="h-6 w-6 rounded-full border border-black/10"
                  style={{ background: color }}
                />
              ))}
            </div>
          </div>

          <div className="mt-auto border-t border-border/60 pt-5">
            {mode === "create" ? (
              <div className="flex flex-col gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-txt-2">
                    {t("templateGallery.deckName")}
                  </span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void submitCreate();
                    }}
                    className="w-full rounded-xl border border-border bg-ink-300/50 px-3 py-2.5 text-sm text-txt-1 outline-none focus:border-txt-1"
                    autoFocus
                  />
                </label>
                {/* With a single subject there is nothing to choose, so the picker stays hidden. */}
                {subjects.length > 1 ? (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-txt-2">
                      {t("templateGallery.deckSubject")}
                    </span>
                    <Select
                      value={subjectId ?? ""}
                      onChange={(event) => setSubjectId(Number(event.target.value))}
                      aria-label={t("templateGallery.deckSubject")}
                    >
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id} data-meta={subject.academicYear}>
                          {subject.name}
                        </option>
                      ))}
                    </Select>
                  </label>
                ) : null}
              </div>
            ) : (
              <p className="text-xs leading-5 text-txt-4">
                {t("templateGallery.applyHint", { count: starterSlideCount })}
              </p>
            )}

            <div className="mt-4 grid gap-2">
              {mode === "create" ? (
                <button
                  type="button"
                  onClick={() => void submitCreate()}
                  disabled={!title.trim() || busy}
                  className="btn-primary flex h-11 items-center justify-center gap-2 px-4 text-sm disabled:opacity-50"
                >
                  <Icon.Plus size={16} />
                  {busy ? t("templateGallery.creating") : t("templateGallery.create")}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onApply?.(selected.id, false)}
                    className="btn-primary flex h-11 items-center justify-center gap-2 px-4 text-sm"
                  >
                    <Icon.Palette size={16} />
                    {t("templateGallery.applyStyle")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onApply?.(selected.id, true)}
                    className="flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-ink-200 px-4 text-xs font-semibold text-txt-2 hover:border-border-hi hover:text-txt-1"
                  >
                    <Icon.Grid size={15} />
                    {t("templateGallery.useStarter", { count: starterSlideCount })}
                  </button>
                </>
              )}
            </div>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <div className="border-b border-border/60 bg-ink-100/95 px-6 pb-4 pt-5 backdrop-blur">
            <div className="relative">
              <Icon.Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("templateGallery.search")}
                className="w-full rounded-xl border border-border bg-ink-200/70 py-2.5 pl-10 pr-3 text-sm text-txt-1 outline-none focus:border-txt-1"
              />
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {DECK_TEMPLATE_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    category === item
                      ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
                      : "bg-ink-200 text-txt-3 hover:bg-ink-300 hover:text-txt-1"
                  }`}
                >
                  {t(`templateGallery.categories.${CATEGORY_KEY[item]}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {visibleTemplates.length ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                {visibleTemplates.map((template) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    selected={template.id === selected.id}
                    categoryLabel={t(`templateGallery.categories.${CATEGORY_KEY[template.category]}`)}
                    onSelect={() => setSelectedId(template.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-txt-4">
                {t("templateGallery.empty")}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>,
    document.body,
  );
}
