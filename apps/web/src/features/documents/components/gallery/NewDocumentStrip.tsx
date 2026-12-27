import { useTranslation } from "react-i18next";
import { Grid, Plus, Spinner } from "@tapizlabs/ui";
import { DOCUMENT_TEMPLATE_ICONS } from "../documentTemplateIcons";
import { DocumentTemplatePreview } from "../DocumentTemplatePreview";
import { DOCUMENT_TEMPLATES } from "../../templates/documentTemplates";

interface NewDocumentStripProps {
  busy: boolean;
  /** Makes a document from the template at once, as a word processor's start screen does. */
  onCreate: (title: string, templateId: string) => void;
  /** Opens the whole catalogue. */
  onMore: () => void;
}

const SHOWN = DOCUMENT_TEMPLATES.filter((template) => template.id !== "blank").slice(0, 5);
const TILE = "group flex w-28 shrink-0 cursor-pointer flex-col gap-1.5 text-left disabled:pointer-events-none disabled:opacity-50";
const PAGE = "flex aspect-[210/282] w-full items-center justify-center rounded-sm border border-(--tapiz-card-border) group-hover:border-(--tapiz-accent) group-hover:shadow-(--tapiz-shadow-md)";

export function NewDocumentStrip({ busy, onCreate, onMore }: NewDocumentStripProps) {
  const { t } = useTranslation("documents");
  const nameOf = (template: (typeof DOCUMENT_TEMPLATES)[number]) => template.name ?? t(`templates.items.${template.id}.name`);

  return (
    <section aria-label={t("actions.newDocument")} className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-bg-soft) p-3">
      <h2 className="mb-2 text-xs font-semibold text-txt-3">{t("actions.newDocument")}</h2>
      <div className="flex gap-3 overflow-x-auto pb-1">
        <button type="button" className={TILE} disabled={busy} onClick={() => onCreate(t("templates.defaultTitle"), "blank")}>
          <span className={`${PAGE} tapiz-doc-paper bg-white text-neutral-500`}>{busy ? <Spinner /> : <Plus size={28} />}</span>
          <span className="truncate text-xs font-medium text-txt-1">{t("word.blank")}</span>
        </button>
        {SHOWN.map((template) => (
          <button key={template.id} type="button" className={TILE} disabled={busy} title={nameOf(template)} onClick={() => onCreate(nameOf(template), template.id)}>
            <span className="w-full overflow-hidden rounded-sm group-hover:shadow-(--tapiz-shadow-md)">
              <DocumentTemplatePreview content={template.build().content ?? []} icon={DOCUMENT_TEMPLATE_ICONS[template.icon]} />
            </span>
            <span className="truncate text-xs font-medium text-txt-1">{nameOf(template)}</span>
          </button>
        ))}
        <button type="button" className={TILE} disabled={busy} onClick={onMore}>
          <span className={`${PAGE} border-dashed text-txt-3`}><Grid size={24} /></span>
          <span className="truncate text-xs font-medium text-txt-1">{t("word.moreTemplates")}</span>
        </button>
      </div>
    </section>
  );
}
