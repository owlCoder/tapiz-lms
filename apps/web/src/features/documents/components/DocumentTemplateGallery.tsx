import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Input, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import {
  DOCUMENT_TEMPLATES,
  DOCUMENT_TEMPLATE_CATEGORIES,
  facultyTemplateOptionId,
  getTemplateBlockCount,
  isFacultyTemplateOptionId,
  type DocumentTemplate,
  type DocumentTemplateCategory,
  type DocumentTemplateIcon,
} from "../templates/documentTemplates";
import { useDocumentTemplatePreview, useDocumentTemplates } from "../hooks/useDocumentTemplates";

export interface DocumentCreateTarget {
  subjectId: number;
  folderId: number | null;
}

interface Props {
  open: boolean;
  busy?: boolean;
  /** Subjects a new document may belong to. Always offered, so a document is never filed blindly. */
  subjects: { id: number; name: string; academicYear?: string }[];
  /** Preselected subject/folder when the create started from a known place in the tree. */
  defaultTarget: DocumentCreateTarget | null;
  onClose: () => void;
  onCreate: (title: string, templateId: string, subjectId: number) => void | Promise<void>;
}

/** Glyph per template, resolved from the curated design-system icon set. */
const ICONS: Record<DocumentTemplateIcon, (props: { size: number }) => React.ReactNode> = {
  FileText: ({ size }) => <Icon.FileText size={size} />,
  BookOpen: ({ size }) => <Icon.BookOpen size={size} />,
  ClipboardCheck: ({ size }) => <Icon.ClipboardCheck size={size} />,
  Calendar: ({ size }) => <Icon.Calendar size={size} />,
  Users: ({ size }) => <Icon.Users size={size} />,
  Trophy: ({ size }) => <Icon.Trophy size={size} />,
  FlaskConical: ({ size }) => <Icon.FlaskConical size={size} />,
  BarChart: ({ size }) => <Icon.BarChart size={size} />,
  CheckSquare: ({ size }) => <Icon.CheckSquare size={size} />,
  Mail: ({ size }) => <Icon.Mail size={size} />,
  Presentation: ({ size }) => <Icon.Presentation size={size} />,
  Search: ({ size }) => <Icon.Search size={size} />,
};

const TemplateGlyph = ({ icon, size }: { icon: DocumentTemplateIcon; size: number }) =>
  <>{ICONS[icon]({ size })}</>;

interface PreviewNode {
  type?: string;
  text?: string;
  attrs?: { level?: number };
  content?: PreviewNode[];
}

const previewText = (node: PreviewNode): string => {
  if (node.text) return node.text;
  return node.content?.map(previewText).join(" ").trim() ?? "";
};

function PreviewBlock({ node }: { node: PreviewNode }) {
  const text = previewText(node);

  if (node.type === "heading") {
    const primary = node.attrs?.level === 1;
    return (
      <div className={`${primary ? "text-[6px] leading-[8px]" : "text-[5px] leading-[7px]"} truncate font-bold text-slate-800`}>
        {text || <span className="block h-1.5 w-3/5 rounded-full bg-slate-700" />}
      </div>
    );
  }

  if (node.type === "paragraph") {
    return text ? (
      <div className="truncate text-[4px] leading-[6px] text-slate-500">{text}</div>
    ) : (
      <div className="space-y-0.5">
        <span className="block h-0.5 w-full rounded-full bg-slate-200" />
        <span className="block h-0.5 w-4/5 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (node.type === "bulletList" || node.type === "orderedList") {
    return (
      <div className="space-y-0.5">
        {(node.content ?? []).slice(0, 4).map((item, index) => (
          <div key={index} className="flex items-center gap-1 text-[4px] leading-[5px] text-slate-500">
            <span className="w-2 shrink-0 text-right text-blue-500">
              {node.type === "orderedList" ? `${index + 1}.` : "•"}
            </span>
            <span className="truncate">{previewText(item) || "________________________"}</span>
          </div>
        ))}
      </div>
    );
  }

  if (node.type === "table") {
    const rows = (node.content ?? []).slice(0, 4);
    const columnCount = Math.max(1, Math.min(4, rows[0]?.content?.length ?? 1));
    return (
      <div className="overflow-hidden rounded-[2px] border border-slate-200">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="grid border-b border-slate-200 last:border-b-0"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {(row.content ?? []).slice(0, columnCount).map((cell, cellIndex) => (
              <span
                key={cellIndex}
                className={`h-3 truncate border-r border-slate-200 px-0.5 text-[3.5px] leading-3 last:border-r-0 ${rowIndex === 0 ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-400"}`}
              >
                {previewText(cell)}
              </span>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return text ? <div className="truncate text-[4px] text-slate-400">{text}</div> : null;
}

function DocumentMiniPreview({
  content,
  icon,
  loading,
}: {
  content: unknown[];
  icon: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[10.75rem]">
      <div className="absolute inset-x-2.5 top-2 h-full rotate-2 rounded-lg border border-border/35 bg-ink-300/65" />
      <div className="relative aspect-[210/282] overflow-hidden rounded-lg border border-slate-200 bg-white px-3 py-3 shadow-lg">
        <span className="absolute right-0 top-0 h-8 w-8 border-b border-l border-slate-200 bg-slate-50 [clip-path:polygon(100%_0,100%_100%,0_0)]" />
        <span className="mb-2 flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
          {icon}
        </span>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <span className="block h-1.5 w-3/5 rounded-full bg-slate-300" />
            <span className="block h-1 w-full rounded-full bg-slate-200" />
            <span className="block h-1 w-5/6 rounded-full bg-slate-200" />
            <span className="mt-3 block h-12 rounded border border-slate-200 bg-slate-50" />
          </div>
        ) : content.length ? (
          <div className="space-y-1.5">
            {(content as PreviewNode[]).slice(0, 10).map((node, index) => (
              <PreviewBlock key={index} node={node} />
            ))}
          </div>
        ) : (
          <div className="mt-5 space-y-2">
            <span className="block h-1 w-full rounded-full bg-slate-100" />
            <span className="block h-1 w-5/6 rounded-full bg-slate-100" />
            <span className="block h-1 w-2/3 rounded-full bg-slate-100" />
          </div>
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent" />
      </div>
    </div>
  );
}

function TemplateOption({
  name,
  description,
  icon,
  active,
  onSelect,
  onOpen,
}: {
  name: string;
  description: string;
  icon: React.ReactNode;
  active: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      onDoubleClick={onOpen}
      className={`group relative grid min-h-24 min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-150 ${
        active
          ? "border-primary-300/55 bg-primary-300/10 shadow-sm ring-1 ring-primary-300/10"
          : "border-border/55 bg-ink-100/55 hover:-translate-y-0.5 hover:border-border-hi hover:bg-ink-100"
      }`}
    >
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
          active
            ? "border-primary-300/20 bg-primary-300/15 text-primary-300"
            : "border-border/45 bg-ink-200/75 text-txt-3 group-hover:text-txt-2"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 pt-0.5">
        <span className={`block truncate text-xs-plus font-semibold ${active ? "text-txt-1" : "text-txt-2"}`}>
          {name}
        </span>
        <span className="mt-1 line-clamp-2 block text-2xs leading-4 text-txt-4">
          {description}
        </span>
      </span>
      {active ? (
        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-300 text-ink-000 shadow-sm">
          <Icon.Check size={12} />
        </span>
      ) : null}
    </button>
  );
}

/**
 * Starter picker for a new document: template, name and destination subject in one step.
 *
 * The subject is chosen here rather than inferred, because a create started from the page header or
 * the empty state names no place in the tree - defaulting to the first subject silently filed
 * documents under whichever subject happened to sort first.
 */
export function DocumentTemplateGallery({
  open, busy = false, subjects, defaultTarget, onClose, onCreate,
}: Props) {
  const { t } = useTranslation("documents");
  const [category, setCategory] = useState<DocumentTemplateCategory | "all">("all");
  const [selectedId, setSelectedId] = useState("blank");
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const selectedFacultyId = isFacultyTemplateOptionId(selectedId)
    ? Number(selectedId.slice("faculty:".length))
    : null;

  /*
   * Render-phase reset (React's "adjusting state when a prop changes" pattern): each time the
   * gallery opens, seed the form from the target it was opened with rather than keeping whatever
   * the previous create left behind.
   */
  const [prevOpen, setPrevOpen] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setCategory("all");
      setSelectedId("blank");
      setTitle(t("templates.defaultTitle"));
      setSubjectId(defaultTarget?.subjectId ?? subjects[0]?.id ?? null);
      setQuery("");
    }
  }

  const visible = useMemo<DocumentTemplate[]>(
    () => {
      const normalized = query.trim().toLocaleLowerCase();
      return DOCUMENT_TEMPLATES.filter((template) => {
        if (category !== "all" && template.category !== category) return false;
        if (!normalized) return true;
        const name = template.name ?? t(`templates.items.${template.id}.name`);
        const description = template.description ?? t(`templates.items.${template.id}.description`);
        return `${name} ${description}`.toLocaleLowerCase().includes(normalized);
      });
    },
    [category, query, t],
  );

  /*
   * Faculty templates are only fetched while the gallery is open: most document creates use a
   * built-in, so there is no reason to hold a request open for a list nobody looked at.
   */
  const { data: facultyTemplates = [] } = useDocumentTemplates(open);
  const { data: selectedFacultyPreview, isFetching: previewLoading } = useDocumentTemplatePreview(
    selectedFacultyId,
    open,
  );
  // Shown only under "all": they carry no category, so a category filter would silently hide them.
  const showFaculty = category === "all" && facultyTemplates.length > 0;

  const trimmed = title.trim();
  const canSubmit = Boolean(trimmed) && subjectId != null && !busy;
  const selectedTemplate = DOCUMENT_TEMPLATES.find((template) => template.id === selectedId);
  const selectedFaculty = selectedFacultyId == null
    ? undefined
    : facultyTemplates.find((template) => template.id === selectedFacultyId);
  const selectedPreviewContent = useMemo(
    () => selectedTemplate?.build().content ?? selectedFacultyPreview?.content.content ?? [],
    [selectedFacultyPreview, selectedTemplate],
  );
  const selectedName = selectedTemplate
    ? selectedTemplate.name ?? t(`templates.items.${selectedTemplate.id}.name`)
    : selectedFaculty?.name ?? t("templates.title");
  const selectedDescription = selectedTemplate
    ? selectedTemplate.description ?? t(`templates.items.${selectedTemplate.id}.description`)
    : selectedFaculty?.description
      ?? (selectedFaculty?.createdByName
        ? t("templates.facultyBy", { name: selectedFaculty.createdByName })
        : t("templates.facultyShared"));
  const selectedHint = selectedFaculty
    ? t("templates.facultyHint")
    : selectedTemplate?.id === "blank"
      ? t("templates.blankHint")
      : selectedTemplate
        ? t("templates.blockHint", { count: getTemplateBlockCount(selectedTemplate.id) })
        : "";

  if (!open) return null;

  const submit = () => {
    if (!canSubmit || subjectId == null) return;
    void onCreate(trimmed, selectedId, subjectId);
  };

  const openTemplate = (id: string) => {
    setSelectedId(id);
    if (!canSubmit || subjectId == null) return;
    void onCreate(trimmed, id, subjectId);
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("templates.title")}
      subtitle={t("templates.subtitle")}
      icon={<Icon.FileText size={18} />}
      size="2xl"
      xShown
      closeLabel={t("actions.cancel")}
      footer={
        <>
          <Button type="button" variant="ghost" size="sm" icon={<Icon.X size={14} />} onClick={onClose}>
            {t("actions.cancel")}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={<Icon.Plus size={14} />}
            loading={busy}
            disabled={!canSubmit}
            onClick={submit}
          >
            {t("dialogs.create")}
          </Button>
        </>
      }
    >
      <form
        className="grid min-w-0 gap-4 lg:h-[min(58vh,34rem)] lg:min-h-0 lg:grid-cols-[17.5rem_minmax(0,1fr)]"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <aside className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-100/48 p-3.5">
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary-300/7 blur-2xl" />
          <div className="relative flex items-center gap-2 text-3xs font-bold uppercase tracking-[0.14em] text-primary-300">
            <Icon.FileText size={13} />
            Tapiz Docs
          </div>

          <div className="relative mt-3">
            <DocumentMiniPreview
              content={selectedPreviewContent}
              loading={selectedFacultyId != null && previewLoading}
              icon={selectedTemplate
                ? <TemplateGlyph icon={selectedTemplate.icon} size={13} />
                : <Icon.Faculty size={13} />}
            />
          </div>

          <div className="relative mt-3 min-w-0 text-center">
            <h4 className="truncate text-sm font-semibold text-txt-1">{selectedName}</h4>
            <p className="mx-auto mt-0.5 line-clamp-1 max-w-60 text-2xs leading-4 text-txt-4">
              {selectedDescription}
            </p>
            <span className="mx-auto mt-1.5 flex w-full max-w-[15rem] items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 px-2.5 py-1.5 text-center text-[10px] font-medium leading-3.5 text-primary-300 [overflow-wrap:anywhere]">
              {selectedHint}
            </span>
          </div>

          <div className="relative mt-auto space-y-2 border-t border-border/55 pt-3">
            <label className="block">
              <span className="mb-1.5 block text-2xs font-semibold text-txt-3">
                {t("dialogs.documentNameLabel")}
              </span>
              <Input
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("dialogs.documentNameLabel")}
              />
            </label>
            {/* With a single subject there is nothing to choose, so the picker stays hidden. */}
            {subjects.length > 1 ? (
              <label className="block">
                <span className="mb-1.5 block text-2xs font-semibold text-txt-3">
                  {t("templates.subjectLabel")}
                </span>
                <Select
                  value={subjectId ?? ""}
                  onChange={(event) => setSubjectId(Number(event.target.value))}
                  aria-label={t("templates.subjectLabel")}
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
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-txt-1">{t("templates.galleryLabel")}</h4>
              <p className="mt-0.5 text-2xs text-txt-4">
                {t("templates.galleryCount", { count: visible.length })}
              </p>
            </div>
            <label className="relative block w-full shrink-0 sm:w-64">
              <Icon.Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-txt-4"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("templates.searchPlaceholder")}
                aria-label={t("templates.searchPlaceholder")}
                className="h-10 w-full rounded-xl border border-border/60 bg-ink-100/60 pl-9 pr-3 text-xs text-txt-1 outline-none transition focus:border-primary-300/55 focus:ring-2 focus:ring-primary-300/10"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["all", ...DOCUMENT_TEMPLATE_CATEGORIES] as const).map((id) => {
              const count = id === "all"
                ? DOCUMENT_TEMPLATES.length
                : DOCUMENT_TEMPLATES.filter((template) => template.category === id).length;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`flex h-8 min-w-max items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-2xs font-medium transition-colors ${
                    category === id
                      ? "border-primary-300/25 bg-primary-300/13 text-primary-300"
                      : "border-border/50 bg-ink-100/45 text-txt-3 hover:border-border-hi hover:bg-ink-200 hover:text-txt-1"
                  }`}
                >
                  <span>{t(`templates.categories.${id}`)}</span>
                  <span className={`shrink-0 text-[9px] tabular-nums ${category === id ? "text-primary-300/75" : "text-txt-4"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
            <div
              role="radiogroup"
              aria-label={t("templates.title")}
              className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {visible.map((template) => {
                const active = template.id === selectedId;
                const templateName = template.name ?? t(`templates.items.${template.id}.name`);
                const templateDescription = template.description
                  ?? t(`templates.items.${template.id}.description`);
                return (
                  <TemplateOption
                    key={template.id}
                    name={templateName}
                    description={templateDescription}
                    icon={<TemplateGlyph icon={template.icon} size={17} />}
                    active={active}
                    onSelect={() => setSelectedId(template.id)}
                    onOpen={() => openTemplate(template.id)}
                  />
                );
              })}

              {!visible.length ? (
                <div className="col-span-full flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-ink-100/35 px-6 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-200 text-txt-4">
                    <Icon.Search size={18} />
                  </span>
                  <strong className="mt-3 text-xs-plus font-semibold text-txt-2">{t("templates.noResults")}</strong>
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-2 text-2xs font-semibold text-primary-300 hover:opacity-75"
                  >
                    {t("templates.clearSearch")}
                  </button>
                </div>
              ) : null}
            </div>

            {showFaculty ? (
              <div className="mt-5 flex flex-col gap-2">
                <p className="text-2xs font-semibold uppercase tracking-wide text-txt-4">
                  {t("templates.facultySection")}
                </p>
                <div
                  role="radiogroup"
                  aria-label={t("templates.facultySection")}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {facultyTemplates.map((template) => {
                    const id = facultyTemplateOptionId(template.id);
                    const active = id === selectedId;
                    return (
                      <TemplateOption
                        key={id}
                        name={template.name}
                        description={template.description
                          ?? (template.createdByName
                            ? t("templates.facultyBy", { name: template.createdByName })
                            : t("templates.facultyShared"))}
                        icon={<Icon.Faculty size={17} />}
                        active={active}
                        onSelect={() => setSelectedId(id)}
                        onOpen={() => openTemplate(id)}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* A hidden submit keeps Enter-in-the-title-field working now that the visible submit
            button lives in the modal's pinned footer, outside this form. */}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </BaseModal>
  );
}
