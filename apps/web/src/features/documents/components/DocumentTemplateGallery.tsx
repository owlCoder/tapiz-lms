import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Input, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import {
  DOCUMENT_TEMPLATES,
  DOCUMENT_TEMPLATE_CATEGORIES,
  facultyTemplateOptionId,
  getTemplateBlockCount,
  isFacultyTemplateOptionId,
} from "../templates/documentTemplates";
import type { DocumentTemplate, DocumentTemplateIcon } from "../templates/templateTypes";
import { useDocumentTemplatePreview, useDocumentTemplates } from "../hooks/useDocumentTemplates";
import { DocumentTemplateOption } from "./DocumentTemplateOption";
import { DocumentTemplatePreview } from "./DocumentTemplatePreview";
import { useDocumentTemplateForm, type DocumentCreateTarget } from "./useDocumentTemplateForm";

export type { DocumentCreateTarget } from "./useDocumentTemplateForm";

interface Props {
  open: boolean;
  busy?: boolean;
  subjects: { id: number; name: string; academicYear?: string }[];
  defaultTarget: DocumentCreateTarget | null;
  onClose: () => void;
  onCreate: (title: string, templateId: string, subjectId: number) => void | Promise<void>;
}

const ICONS: Record<DocumentTemplateIcon, (props: { size: number }) => React.ReactNode> = {
  FileText: ({ size }) => <Icon.FileText size={size} />, BookOpen: ({ size }) => <Icon.BookOpen size={size} />,
  ClipboardCheck: ({ size }) => <Icon.ClipboardCheck size={size} />, Calendar: ({ size }) => <Icon.Calendar size={size} />,
  Users: ({ size }) => <Icon.Users size={size} />, Trophy: ({ size }) => <Icon.Trophy size={size} />,
  FlaskConical: ({ size }) => <Icon.FlaskConical size={size} />, BarChart: ({ size }) => <Icon.BarChart size={size} />,
  CheckSquare: ({ size }) => <Icon.CheckSquare size={size} />, Mail: ({ size }) => <Icon.Mail size={size} />,
  Presentation: ({ size }) => <Icon.Presentation size={size} />, Search: ({ size }) => <Icon.Search size={size} />,
};

const TemplateGlyph = ({ icon, size }: { icon: DocumentTemplateIcon; size: number }) => <>{ICONS[icon]({ size })}</>;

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
  const selectedDescription = selectedTemplate ? selectedTemplate.description ?? t(`templates.items.${selectedTemplate.id}.description`) : selectedFaculty?.description ?? (selectedFaculty?.createdByName ? t("templates.facultyBy", { name: selectedFaculty.createdByName }) : t("templates.facultyShared"));
  const selectedHint = selectedFaculty ? t("templates.facultyHint") : selectedTemplate?.id === "blank" ? t("templates.blankHint") : selectedTemplate ? t("templates.blockHint", { count: getTemplateBlockCount(selectedTemplate.id) }) : "";
  const trimmed = form.title.trim();
  const canSubmit = Boolean(trimmed) && form.subjectId != null && !busy;
  if (!open) return null;

  const submit = (templateId = form.selectedId) => {
    if (!canSubmit || form.subjectId == null) return;
    void onCreate(trimmed, templateId, form.subjectId);
  };

  return <BaseModal isOpen onClose={onClose} title={t("templates.title")} subtitle={t("templates.subtitle")} icon={<Icon.FileText size={18} />} size="2xl" xShown closeLabel={t("actions.cancel")} footer={<><Button type="button" variant="secondary" size="sm" icon={<Icon.X size={14} />} onClick={onClose}>{t("actions.cancel")}</Button><Button type="button" variant="primary" size="sm" icon={<Icon.Plus size={14} />} loading={busy} disabled={!canSubmit} onClick={() => submit()}>{t("dialogs.create")}</Button></>}>
    <form className="grid min-w-0 gap-4 lg:h-[min(58vh,34rem)] lg:min-h-0 lg:grid-cols-[17.5rem_minmax(0,1fr)]" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <aside className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-100/48 p-3.5">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-(--tapiz-selected-soft) blur-2xl" />
        <div className="relative flex items-center gap-2 text-3xs font-bold uppercase tracking-[0.14em] text-primary-300"><Icon.FileText size={13} />Tapiz Docs</div>
        <div className="relative mt-3"><DocumentTemplatePreview content={selectedPreviewContent} loading={selectedFacultyId != null && previewLoading} icon={selectedTemplate ? <TemplateGlyph icon={selectedTemplate.icon} size={13} /> : <Icon.Faculty size={13} />} /></div>
        <div className="relative mt-3 min-w-0 text-center"><h4 className="truncate text-sm font-semibold text-txt-1">{selectedName}</h4><p className="mx-auto mt-0.5 line-clamp-1 max-w-60 text-2xs leading-4 text-txt-4">{selectedDescription}</p><span className="mx-auto mt-1.5 flex w-full max-w-[15rem] items-center justify-center rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 py-1.5 text-center text-[0.625rem] font-medium leading-3.5 text-txt-1 [overflow-wrap:anywhere]">{selectedHint}</span></div>
        <div className="relative mt-auto space-y-2 border-t border-border/55 pt-3"><label className="block"><span className="mb-1.5 block text-2xs font-semibold text-txt-3">{t("dialogs.documentNameLabel")}</span><Input autoFocus value={form.title} onChange={(event) => form.setTitle(event.target.value)} placeholder={t("dialogs.documentNameLabel")} /></label>{subjects.length > 1 ? <label className="block"><span className="mb-1.5 block text-2xs font-semibold text-txt-3">{t("templates.subjectLabel")}</span><Select value={form.subjectId ?? ""} onChange={(event) => form.setSubjectId(Number(event.target.value))} aria-label={t("templates.subjectLabel")}>{subjects.map((subject) => <option key={subject.id} value={subject.id} data-meta={subject.academicYear}>{subject.name}</option>)}</Select></label> : null}</div>
      </aside>
      <section className="flex min-h-0 min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h4 className="text-sm font-semibold text-txt-1">{t("templates.galleryLabel")}</h4><p className="mt-0.5 text-2xs text-txt-4">{t("templates.galleryCount", { count: visible.length })}</p></div><label className="relative block w-full shrink-0 sm:w-64"><Icon.Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" /><input value={form.query} onChange={(event) => form.setQuery(event.target.value)} placeholder={t("templates.searchPlaceholder")} aria-label={t("templates.searchPlaceholder")} className="h-10 w-full rounded-xl border border-border/60 bg-ink-100/60 pl-9 pr-3 text-xs text-txt-1 outline-none transition focus:border-txt-1 focus:ring-2 focus:ring-txt-1/10" /></label></div>
        <div className="flex flex-wrap gap-1.5">{(["all", ...DOCUMENT_TEMPLATE_CATEGORIES] as const).map((id) => { const count = id === "all" ? DOCUMENT_TEMPLATES.length : DOCUMENT_TEMPLATES.filter((template) => template.category === id).length; return <button key={id} type="button" onClick={() => form.setCategory(id)} className={`flex h-8 min-w-max items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-2xs font-medium transition-colors ${form.category === id ? "border-transparent bg-(--tapiz-icon-tile-bg) text-(--tapiz-icon-tile-fg)" : "border-border/50 bg-ink-100/45 text-txt-3 hover:border-border-hi hover:bg-ink-200 hover:text-txt-1"}`}><span>{t(`templates.categories.${id}`)}</span><span className={`shrink-0 text-[0.5625rem] tabular-nums ${form.category === id ? "opacity-70" : "text-txt-4"}`}>{count}</span></button>; })}</div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1"><div role="radiogroup" aria-label={t("templates.title")} className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">{visible.map((template) => <DocumentTemplateOption key={template.id} name={template.name ?? t(`templates.items.${template.id}.name`)} description={template.description ?? t(`templates.items.${template.id}.description`)} icon={<TemplateGlyph icon={template.icon} size={17} />} active={template.id === form.selectedId} onSelect={() => form.setSelectedId(template.id)} onOpen={() => { form.setSelectedId(template.id); submit(template.id); }} />)}{!visible.length ? <div className="col-span-full flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-ink-100/35 px-6 text-center"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-200 text-txt-4"><Icon.Search size={18} /></span><strong className="mt-3 text-xs-plus font-semibold text-txt-2">{t("templates.noResults")}</strong><button type="button" onClick={() => form.setQuery("")} className="mt-2 text-2xs font-semibold text-primary-300 hover:opacity-75">{t("templates.clearSearch")}</button></div> : null}</div>{form.category === "all" && facultyTemplates.length > 0 ? <div className="mt-5 flex flex-col gap-2"><p className="text-2xs font-semibold uppercase tracking-wide text-txt-4">{t("templates.facultySection")}</p><div role="radiogroup" aria-label={t("templates.facultySection")} className="grid grid-cols-1 gap-2 sm:grid-cols-2">{facultyTemplates.map((template) => { const id = facultyTemplateOptionId(template.id); return <DocumentTemplateOption key={id} name={template.name} description={template.description ?? (template.createdByName ? t("templates.facultyBy", { name: template.createdByName }) : t("templates.facultyShared"))} icon={<Icon.Faculty size={17} />} active={id === form.selectedId} onSelect={() => form.setSelectedId(id)} onOpen={() => { form.setSelectedId(id); submit(id); }} />; })}</div></div> : null}</div>
      </section>
      <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
    </form>
  </BaseModal>;
}
