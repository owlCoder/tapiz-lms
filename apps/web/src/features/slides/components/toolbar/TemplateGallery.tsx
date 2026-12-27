import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, EmptyState, Grid, Layers, Palette, Plus, Presentation, Search, Select, X } from "@tapizlabs/ui";
import { FilterChip } from "../../../../shared/components/ui/FilterChip";
import { DeckThemePreview } from "../browser/DeckThemePreview";
import { DeckTemplateCard } from "./DeckTemplateCard";
import {
  DECK_TEMPLATE_CATEGORIES,
  DECK_TEMPLATES,
  getTemplateSlideCount,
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

  /* Re-seed the picker each time the dialog opens: the target depends on where the create started. */
  useEffect(() => {
    if (!open) return;
    setSubjectId(defaultSubjectId ?? subjects[0]?.id ?? null); // eslint-disable-line react-hooks/set-state-in-effect
  }, [open, defaultSubjectId, subjects]);

  if (!open) return null;

  const submitCreate = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle || !onCreate || busy || subjectId == null) return;
    await onCreate(cleanTitle, selected.id, subjectId);
  };

  return (
    <BaseModal
      isOpen
      onClose={() => { if (!busy) onClose(); }}
      size="2xl"
      icon={<Presentation size={18} />}
      title={mode === "create" ? t("templateGallery.createTitle") : t("templateGallery.applyTitle")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("templateGallery.close")}</Button>
          {mode === "create" ? (
            <Button variant="primary" icon={<Plus size={15} />} loading={busy} disabled={!title.trim()} onClick={() => void submitCreate()}>
              {t("templateGallery.create")}
            </Button>
          ) : (
            <>
              <Button variant="secondary" icon={<Grid size={15} />} onClick={() => onApply?.(selected.id, true)}>
                {t("templateGallery.useStarter", { count: starterSlideCount })}
              </Button>
              <Button variant="primary" icon={<Palette size={15} />} onClick={() => onApply?.(selected.id, false)}>
                {t("templateGallery.applyStyle")}
              </Button>
            </>
          )}
        </>
      )}
    >
      <div className="grid grid-cols-1 gap-4 text-left lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="space-y-3">
          {mode === "create" ? (
            <>
              <label className="block">
                <span className="label">{t("templateGallery.deckName")}</span>
                <input
                  autoFocus
                  className="input-field"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter") void submitCreate(); }}
                />
              </label>
              {/* With a single subject there is nothing to choose, so the picker stays hidden. */}
              {subjects.length > 1 && (
                <label className="block">
                  <span className="label">{t("templateGallery.deckSubject")}</span>
                  <Select value={subjectId ?? ""} onChange={(event) => setSubjectId(Number(event.target.value))} aria-label={t("templateGallery.deckSubject")}>
                    {subjects.map((subject) => <option key={subject.id} value={subject.id} data-meta={subject.academicYear}>{subject.name}</option>)}
                  </Select>
                </label>
              )}
            </>
          ) : (
            <p className="text-sm text-txt-3">{t("templateGallery.applyHint", { count: starterSlideCount })}</p>
          )}
          <div className="hidden space-y-2 lg:block">
            <DeckThemePreview template={selected} className="w-full" />
            <p className="text-sm font-semibold text-txt-1">{selected.name}</p>
            <p className="text-xs text-txt-4">{t(`templateGallery.categoryDescriptions.${CATEGORY_KEY[selected.category]}`)}</p>
          </div>
        </div>

        <section className="min-w-0 space-y-3">
          <input className="input-field" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("templateGallery.search")} aria-label={t("templateGallery.search")} />
          <div className="flex flex-wrap gap-1.5">
            {DECK_TEMPLATE_CATEGORIES.map((item) => (
              <FilterChip key={item} icon={<Layers size={13} />} label={t(`templateGallery.categories.${CATEGORY_KEY[item]}`)} active={category === item} onClick={() => setCategory(item)} />
            ))}
          </div>
          {visibleTemplates.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Search />} title={t("templateGallery.empty")} />
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {visibleTemplates.map((template) => (
                <DeckTemplateCard
                  key={template.id}
                  template={template}
                  selected={template.id === selected.id}
                  categoryLabel={t(`templateGallery.categories.${CATEGORY_KEY[template.category]}`)}
                  onSelect={() => setSelectedId(template.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </BaseModal>
  );
}
