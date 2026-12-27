import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, EmptyState, Faculty, FileText, Layers, Plus, Search, Select, X } from "@tapizlabs/ui";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { DOCUMENT_TEMPLATE_ICONS } from "./documentTemplateIcons";
import {
  DOCUMENT_TEMPLATES,
  DOCUMENT_TEMPLATE_CATEGORIES,
  facultyTemplateOptionId,
  getTemplateBlockCount,
  isFacultyTemplateOptionId,
} from "../templates/documentTemplates";
import type { DocumentTemplate } from "../templates/templateTypes";
import { useDocumentTemplatePreview, useDocumentTemplates } from "../hooks/useDocumentTemplates";
import { DocumentTemplateOption } from "./DocumentTemplateOption";
import { DocumentTemplatePreview } from "./DocumentTemplatePreview";
import { useDocumentTemplateForm, type DocumentCreateTarget } from "./useDocumentTemplateForm";


interface Props {
  open: boolean;
  busy?: boolean;
  subjects: { id: number; name: string; academicYear?: string }[];
  defaultTarget: DocumentCreateTarget | null;
  onClose: () => void;
  onCreate: (title: string, templateId: string, subjectId: number) => void | Promise<void>;
}

/** Starter picker for a new document; modal composition stays here while rendering and form state are isolated. */
export function DocumentTemplateGallery({ open, busy = false, subjects, defaultTarget, onClose, onCreate }: Props) {
  const { t } = useTranslation("documents");
  const form = useDocumentTemplateForm({ open, defaultTitle: t("templates.defaultTitle"), defaultTarget, firstSubjectId: subjects[0]?.id ?? null });
  const selectedFacultyId = isFacultyTemplateOptionId(form.selectedId) ? Number(form.selectedId.slice("faculty:".length)) : null;
  const visible = useMemo<DocumentTemplate[]>(() => {
    const normalized = form.query.trim().toLocaleLowerCase();
    return DOCUMENT_TEMPLATES.filter((template) => {
      if (form.category !== "all" && template.category !== form.category) return false;
      if (!normalized) return true;
      const name = template.name ?? t(`templates.items.${template.id}.name`);
      const description = template.description ?? t(`templates.items.${template.id}.description`);
      return `${name} ${description}`.toLocaleLowerCase().includes(normalized);
    });
  }, [form.category, form.query, t]);
  const { data: facultyTemplates = [] } = useDocumentTemplates(open);
  const { data: selectedFacultyPreview, isFetching: previewLoading } = useDocumentTemplatePreview(selectedFacultyId, open);
  const selectedTemplate = DOCUMENT_TEMPLATES.find((template) => template.id === form.selectedId);
  const selectedFaculty = selectedFacultyId == null ? undefined : facultyTemplates.find((template) => template.id === selectedFacultyId);
  const selectedPreviewContent = useMemo(() => selectedTemplate?.build().content ?? selectedFacultyPreview?.content.content ?? [], [selectedFacultyPreview, selectedTemplate]);
  const selectedName = selectedTemplate ? selectedTemplate.name ?? t(`templates.items.${selectedTemplate.id}.name`) : selectedFaculty?.name ?? t("templates.title");
  const selectedHint = selectedFaculty ? t("templates.facultyHint") : selectedTemplate?.id === "blank" ? t("templates.blankHint") : selectedTemplate ? t("templates.blockHint", { count: getTemplateBlockCount(selectedTemplate.id) }) : "";
  const trimmed = form.title.trim();
  const canSubmit = Boolean(trimmed) && form.subjectId != null && !busy;
  if (!open) return null;

  const submit = (templateId = form.selectedId) => {
    if (!canSubmit || form.subjectId == null) return;
    void onCreate(trimmed, templateId, form.subjectId);
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("templates.title")}
      subtitle={t("templates.subtitle")}
      icon={<FileText size={18} />}
      size="2xl"
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("actions.cancel")}</Button>
          <Button variant="primary" icon={<Plus size={15} />} loading={busy} disabled={!canSubmit} onClick={() => submit()}>{t("dialogs.create")}</Button>
        </>
      )}
    >
      <form
        className="grid min-w-0 grid-cols-1 gap-4 text-left lg:grid-cols-[15rem_minmax(0,1fr)]"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="space-y-3">
          <label className="block">
            <span className="label">{t("dialogs.documentNameLabel")}</span>
            <input autoFocus className="input-field" value={form.title} onChange={(event) => form.setTitle(event.target.value)} />
          </label>
          {subjects.length > 1 && (
            <label className="block">
              <span className="label">{t("templates.subjectLabel")}</span>
              <Select value={form.subjectId ?? ""} onChange={(event) => form.setSubjectId(Number(event.target.value))} aria-label={t("templates.subjectLabel")}>
                {subjects.map((subject) => <option key={subject.id} value={subject.id} data-meta={subject.academicYear}>{subject.name}</option>)}
              </Select>
            </label>
          )}
          <div className="hidden space-y-2 rounded-xl border border-(--tapiz-card-border) bg-(--tapiz-bg-soft) p-3 text-center lg:block">
            <DocumentTemplatePreview
              content={selectedPreviewContent}
              loading={selectedFacultyId != null && previewLoading}
              icon={selectedTemplate ? DOCUMENT_TEMPLATE_ICONS[selectedTemplate.icon] : <Faculty size={13} />}
            />
            <p className="truncate text-sm font-semibold text-txt-1">{selectedName}</p>
            <p className="text-xs text-txt-4">{selectedHint}</p>
          </div>
        </div>

        <section className="min-w-0 space-y-3">
          <input
            className="input-field"
            value={form.query}
            onChange={(event) => form.setQuery(event.target.value)}
            placeholder={t("templates.searchPlaceholder")}
            aria-label={t("templates.searchPlaceholder")}
          />
          <div className="flex flex-wrap gap-1.5">
            {(["all", ...DOCUMENT_TEMPLATE_CATEGORIES] as const).map((id) => (
              <FilterChip key={id} icon={<Layers size={13} />} label={t(`templates.categories.${id}`)} active={form.category === id} onClick={() => form.setCategory(id)} />
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState
              size="compact"
              surface={false}
              icon={<Search />}
              title={t("templates.noResults")}
              action={<Button variant="secondary" size="sm" onClick={() => form.setQuery("")}>{t("templates.clearSearch")}</Button>}
            />
          ) : (
            <div role="radiogroup" aria-label={t("templates.title")} className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
              {visible.map((template) => (
                <DocumentTemplateOption
                  key={template.id}
                  name={template.name ?? t(`templates.items.${template.id}.name`)}
                  description={template.description ?? t(`templates.items.${template.id}.description`)}
                  icon={DOCUMENT_TEMPLATE_ICONS[template.icon]}
                  active={template.id === form.selectedId}
                  onSelect={() => form.setSelectedId(template.id)}
                  onOpen={() => {
                    form.setSelectedId(template.id);
                    submit(template.id);
                  }}
                />
              ))}
            </div>
          )}

          {form.category === "all" && facultyTemplates.length > 0 && (
            <div className="space-y-2">
              <p className="label">{t("templates.facultySection")}</p>
              <div role="radiogroup" aria-label={t("templates.facultySection")} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {facultyTemplates.map((template) => {
                  const id = facultyTemplateOptionId(template.id);
                  return (
                    <DocumentTemplateOption
                      key={id}
                      name={template.name}
                      description={template.description ?? (template.createdByName ? t("templates.facultyBy", { name: template.createdByName }) : t("templates.facultyShared"))}
                      icon={<Faculty size={17} />}
                      active={id === form.selectedId}
                      onSelect={() => form.setSelectedId(id)}
                      onOpen={() => {
                        form.setSelectedId(id);
                        submit(id);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </BaseModal>
  );
}
