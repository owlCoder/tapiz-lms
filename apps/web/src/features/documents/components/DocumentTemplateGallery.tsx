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
import { useDocumentTemplates } from "../hooks/useDocumentTemplates";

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
    }
  }

  const visible = useMemo<DocumentTemplate[]>(
    () => (category === "all"
      ? DOCUMENT_TEMPLATES
      : DOCUMENT_TEMPLATES.filter((template) => template.category === category)),
    [category],
  );

  /*
   * Faculty templates are only fetched while the gallery is open: most document creates use a
   * built-in, so there is no reason to hold a request open for a list nobody looked at.
   */
  const { data: facultyTemplates = [] } = useDocumentTemplates(open);
  // Shown only under "all": they carry no category, so a category filter would silently hide them.
  const showFaculty = category === "all" && facultyTemplates.length > 0;

  const trimmed = title.trim();
  const canSubmit = Boolean(trimmed) && subjectId != null && !busy;

  if (!open) return null;

  const submit = () => {
    if (!canSubmit || subjectId == null) return;
    void onCreate(trimmed, selectedId, subjectId);
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("templates.title")}
      subtitle={t("templates.subtitle")}
      icon={<Icon.FileText size={18} />}
      size="xl"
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
        className="flex flex-col gap-4 p-1"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="block flex-1">
            <span className="mb-1.5 block text-xs font-medium text-txt-2">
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
            <label className="block flex-1">
              <span className="mb-1.5 block text-xs font-medium text-txt-2">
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

        <div className="flex flex-wrap gap-1.5">
          {(["all", ...DOCUMENT_TEMPLATE_CATEGORIES] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                category === id
                  ? "bg-primary-300/15 text-primary-300"
                  : "text-txt-3 hover:bg-ink-300/70 hover:text-txt-1"
              }`}
            >
              {t(`templates.categories.${id}`)}
            </button>
          ))}
        </div>

        <div
          role="radiogroup"
          aria-label={t("templates.title")}
          className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3"
        >
          {visible.map((template) => {
            const active = template.id === selectedId;
            return (
              <button
                key={template.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelectedId(template.id)}
                onDoubleClick={submit}
                className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-primary-300/45 bg-primary-300/10"
                    : "border-border/55 bg-ink-200/50 hover:border-border-hi hover:bg-ink-300/60"
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    active ? "bg-primary-300/15 text-primary-300" : "bg-ink-100/70 text-txt-3"
                  }`}
                >
                  <TemplateGlyph icon={template.icon} size={17} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={`truncate text-xs-plus font-semibold ${active ? "text-txt-1" : "text-txt-2"}`}>
                    {t(`templates.items.${template.id}.name`)}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-2xs leading-4 text-txt-4">
                    {t(`templates.items.${template.id}.description`)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {showFaculty && (
          <div className="flex flex-col gap-2">
            <p className="text-2xs font-semibold uppercase tracking-wide text-txt-4">
              {t("templates.facultySection")}
            </p>
            <div
              role="radiogroup"
              aria-label={t("templates.facultySection")}
              className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3"
            >
              {facultyTemplates.map((template) => {
                const id = facultyTemplateOptionId(template.id);
                const active = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedId(id)}
                    onDoubleClick={submit}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-primary-300/45 bg-primary-300/10"
                        : "border-border/55 bg-ink-200/50 hover:border-border-hi hover:bg-ink-300/60"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                        active ? "bg-primary-300/15 text-primary-300" : "bg-ink-100/70 text-txt-3"
                      }`}
                    >
                      <Icon.Faculty size={17} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className={`truncate text-xs-plus font-semibold ${active ? "text-txt-1" : "text-txt-2"}`}>
                        {template.name}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-2xs leading-4 text-txt-4">
                        {template.description
                          ?? (template.createdByName
                            ? t("templates.facultyBy", { name: template.createdByName })
                            : t("templates.facultyShared"))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <p className="text-2xs text-txt-4">
          {isFacultyTemplateOptionId(selectedId)
            ? t("templates.facultyHint")
            : selectedId === "blank"
              ? t("templates.blankHint")
              : t("templates.blockHint", { count: getTemplateBlockCount(selectedId) })}
        </p>

        {/* A hidden submit keeps Enter-in-the-title-field working now that the visible submit
            button lives in the modal's pinned footer, outside this form. */}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </BaseModal>
  );
}
