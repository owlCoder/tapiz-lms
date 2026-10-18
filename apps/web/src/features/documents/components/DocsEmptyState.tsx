import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { DOCUMENT_TEMPLATES } from "../templates/documentTemplates";
import type { DocumentTemplateIcon } from "../templates/templateTypes";
import { DocsLogoMark } from "./DocsLogoMark";

interface Props {
  importing: boolean;
  onCreate: () => void;
  onImport: () => void;
}

const FEATURED_TEMPLATES = DOCUMENT_TEMPLATES.filter(
  (template) => template.featured,
).slice(0, 3);

const TEMPLATE_ICONS: Record<DocumentTemplateIcon, React.ReactNode> = {
  FileText: <Icon.FileText size={18} />,
  BookOpen: <Icon.BookOpen size={18} />,
  ClipboardCheck: <Icon.ClipboardCheck size={18} />,
  Calendar: <Icon.Calendar size={18} />,
  Users: <Icon.Users size={18} />,
  Trophy: <Icon.Trophy size={18} />,
  FlaskConical: <Icon.FlaskConical size={18} />,
  BarChart: <Icon.BarChart size={18} />,
  CheckSquare: <Icon.CheckSquare size={18} />,
  Mail: <Icon.Mail size={18} />,
  Presentation: <Icon.Presentation size={18} />,
  Search: <Icon.Search size={18} />,
};

function DocumentPreview() {
  return (
    <div className="relative mx-auto w-full max-w-70 py-4">
      <div
        aria-hidden
        className="absolute inset-x-5 inset-y-2 rotate-3 rounded-2xl border border-border/50 bg-ink-300/70"
      />
      <div
        aria-hidden
        className="absolute inset-x-2 inset-y-6 -rotate-2 rounded-2xl bg-(--tapiz-selected-soft)"
      />
      {/* An illustration, not the editor page: it follows the theme instead of forcing white paper (`tapiz-doc-paper`). */}
      <div className="relative aspect-[0.72] overflow-hidden rounded-2xl border border-(--tapiz-card-border) bg-(--tapiz-bg-surface-raised) p-[10%] shadow-(--tapiz-card-shadow-hover)">
        <span className="block h-2 w-1/4 rounded-full bg-primary-300" />
        <span className="mt-[8%] block h-4 w-3/4 rounded-full bg-txt-1" />
        <span className="mt-[4%] block h-2 w-1/2 rounded-full bg-txt-4/60" />
        <div className="mt-[13%] space-y-[5%]">
          <span className="block h-1.5 w-full rounded-full bg-border" />
          <span className="block h-1.5 w-11/12 rounded-full bg-border" />
          <span className="block h-1.5 w-full rounded-full bg-border" />
          <span className="block h-1.5 w-4/5 rounded-full bg-border" />
        </div>
        <div className="mt-[13%] overflow-hidden rounded-lg border border-border">
          <div className="grid grid-cols-3 gap-px bg-border">
            {[0, 1, 2].map((cell) => (
              <span key={cell} className="h-5 bg-(--tapiz-selected-soft)" />
            ))}
            {[0, 1, 2, 3, 4, 5].map((cell) => (
              <span key={cell} className="h-5 bg-(--tapiz-bg-surface-raised)" />
            ))}
          </div>
        </div>
        <div className="mt-[13%] space-y-[5%]">
          <span className="block h-1.5 w-full rounded-full bg-border" />
          <span className="block h-1.5 w-2/3 rounded-full bg-border" />
        </div>
      </div>
    </div>
  );
}

export function DocsEmptyState({ importing, onCreate, onImport }: Props) {
  const { t } = useTranslation("documents");

  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-ink-100 p-5 lg:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-55"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 20%, color-mix(in srgb, var(--color-primary-300) 10%, transparent), transparent 28%), radial-gradient(circle at 82% 78%, color-mix(in srgb, var(--color-primary-300) 7%, transparent), transparent 24%)",
        }}
      />

      <section className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-border/65 bg-ink-200/78 shadow-xl backdrop-blur">
        <div className="grid items-center gap-8 p-7 lg:grid-cols-[1.08fr_0.92fr] lg:p-9">
          <div className="text-left">
            <div className="mb-5 flex items-center gap-3">
              <span className="tapiz-icon-tile grid size-12 place-items-center rounded-2xl">
                <DocsLogoMark size={28} />
              </span>
              <div>
                <div className="text-3xs font-bold uppercase tracking-[0.12em] text-primary-300">
                  {t("emptyState.kicker")}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-txt-2">
                  Tapiz Docs
                </div>
              </div>
            </div>

            <h2 className="font-editorial max-w-xl text-3xl text-txt-1">
              {t("emptySelection")}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-txt-3">
              {t("emptySelectionHint")}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onCreate}
                className="btn-primary flex h-11 items-center gap-2 px-5 text-sm"
              >
                <Icon.Plus size={16} />
                {t("actions.newDocument")}
              </button>
              <button
                type="button"
                onClick={onImport}
                disabled={importing}
                className="btn-secondary flex h-11 items-center gap-2 px-5 text-sm disabled:pointer-events-none disabled:opacity-50"
              >
                {importing ? (
                  <Icon.RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Icon.Upload size={16} />
                )}
                {importing
                  ? t("actions.importArchiveBusy")
                  : t("actions.importArchive")}
              </button>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                {
                  icon: <Icon.Layers size={13} />,
                  label: t("emptyState.templatesIncluded"),
                },
                {
                  icon: <Icon.FileText size={13} />,
                  label: t("emptyState.structureIncluded"),
                },
                {
                  icon: <Icon.Pdf size={13} />,
                  label: t("emptyState.exportIncluded"),
                },
              ].map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/55 bg-ink-100/55 px-2.5 py-1 text-3xs font-medium text-txt-3"
                >
                  <span className="text-primary-300">{item.icon}</span>
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative">
            <DocumentPreview />
          </div>
        </div>

        <div className="border-t border-border/50 bg-ink-100/35 px-7 py-5 lg:px-9">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-txt-1">
                {t("emptyState.featuredTemplates")}
              </h3>
              <p className="mt-0.5 text-2xs text-txt-4">
                {t("emptyState.featuredTemplatesHint")}
              </p>
            </div>
            <button
              type="button"
              onClick={onCreate}
              className="shrink-0 text-xs font-semibold text-primary-300 transition-opacity hover:opacity-75"
            >
              {t("emptyState.exploreTemplates")} →
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {FEATURED_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={onCreate}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/55 bg-ink-200/65 p-3 text-left transition hover:-translate-y-0.5 hover:border-border-hi hover:bg-ink-300/70"
              >
                <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl">
                  {TEMPLATE_ICONS[template.icon]}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-txt-1">
                    {t(`templates.items.${template.id}.name`)}
                  </span>
                  <span className="mt-1 block truncate text-3xs text-txt-4 group-hover:text-txt-1">
                    {t("emptyState.openGallery")}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
