import { useTranslation } from "react-i18next";
import { Grid, Plus, Spinner } from "@tapizlabs/ui";
import { DECK_TEMPLATES } from "../../templates/deckTemplates";
import { DeckThemePreview } from "../browser/DeckThemePreview";

interface NewDeckStripProps {
  busy: boolean;
  /** Makes a presentation at once; no theme means an empty one. */
  onCreate: (title: string, themeId: string | null) => void;
  /** Opens the whole catalogue. */
  onMore: () => void;
}

const SHOWN = DECK_TEMPLATES.slice(0, 5);
const TILE = "group flex w-40 shrink-0 cursor-pointer flex-col gap-1.5 text-left disabled:pointer-events-none disabled:opacity-50";
const SLIDE = "flex aspect-video w-full items-center justify-center rounded-md border border-(--tapiz-card-border) group-hover:border-(--tapiz-accent) group-hover:shadow-(--tapiz-shadow-md)";

export function NewDeckStrip({ busy, onCreate, onMore }: NewDeckStripProps) {
  const { t } = useTranslation("slides");

  return (
    <section aria-label={t("list.create")} className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-bg-soft) p-3">
      <h2 className="mb-2 text-xs font-semibold text-txt-3">{t("list.create")}</h2>
      <div className="flex gap-3 overflow-x-auto pb-1">
        <button type="button" className={TILE} disabled={busy} onClick={() => onCreate(t("templateGallery.defaultTitle"), null)}>
          <span className={`${SLIDE} tapiz-doc-paper bg-white text-neutral-500`}>{busy ? <Spinner /> : <Plus size={28} />}</span>
          <span className="truncate text-xs font-medium text-txt-1">{t("start.blank")}</span>
        </button>
        {SHOWN.map((theme) => (
          <button key={theme.id} type="button" className={TILE} disabled={busy} title={theme.name} onClick={() => onCreate(t("templateGallery.defaultTitle"), theme.id)}>
            <DeckThemePreview template={theme} className="w-full group-hover:shadow-(--tapiz-shadow-md)" />
            <span className="truncate text-xs font-medium text-txt-1">{theme.name}</span>
          </button>
        ))}
        <button type="button" className={TILE} disabled={busy} onClick={onMore}>
          <span className={`${SLIDE} border-dashed text-txt-3`}><Grid size={24} /></span>
          <span className="truncate text-xs font-medium text-txt-1">{t("ribbon.allThemes")}</span>
        </button>
      </div>
    </section>
  );
}
