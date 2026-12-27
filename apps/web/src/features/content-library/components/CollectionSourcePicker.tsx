import { useState } from "react";
import type { ContentType } from "@tapizlabs/sdk/content-library";
import { Button, Check, Plus, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useContentSourceCatalog, type ContentSourceCatalogItem } from "../../../shared/hooks/useContentSourceCatalog";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useContentTypeLabels } from "../hooks/useContentTypeLabels";
import { CONTENT_TYPES, referenceKey } from "../models/content";

interface CollectionSourcePickerProps {
  subjects: { id: number; name: string; code: string }[];
  subjectId: number | null;
  /** A subject collection only takes content of its own subject. */
  subjectLocked: boolean;
  selectedKeys: Set<string>;
  onSubjectChange: (id: number | null) => void;
  onAdd: (source: ContentSourceCatalogItem) => void;
}

/** Finds existing content of a subject and adds it to the collection. */
export function CollectionSourcePicker({ subjects, subjectId, subjectLocked, selectedKeys, onSubjectChange, onAdd }: CollectionSourcePickerProps) {
  const { t } = useNamespace("contentLibrary");
  const typeLabels = useContentTypeLabels();
  const [contentType, setContentType] = useState<ContentType>("document");
  const [search, setSearch] = useState("");
  const catalog = useContentSourceCatalog(subjectId);
  const needle = search.trim().toLocaleLowerCase();
  const sources = (catalog.data ?? []).filter((source) => source.kind === contentType && (!needle || source.title.toLocaleLowerCase().includes(needle)));

  return (
    <section className="space-y-3 border-t border-(--tapiz-card-border) pt-4 lg:border-t-0 lg:pt-0">
      <h3 className="text-sm font-semibold text-txt-1">{t("contentLibrary.availableContent")}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="label">{t("contentLibrary.sourceSubject")}</span>
          <Select value={subjectId ?? ""} disabled={subjectLocked} onChange={(event) => onSubjectChange(Number(event.target.value) || null)} aria-label={t("contentLibrary.sourceSubject")}>
            <option value="">{t("contentLibrary.chooseSubject")}</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
          </Select>
        </label>
        <label className="block">
          <span className="label">{t("contentLibrary.contentType")}</span>
          <Select value={contentType} onChange={(event) => setContentType(event.target.value as ContentType)} aria-label={t("contentLibrary.contentType")}>
            {CONTENT_TYPES.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
          </Select>
        </label>
      </div>
      <input className="input-field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("contentLibrary.searchContent")} aria-label={t("contentLibrary.searchContent")} />
      {catalog.isLoading ? (
        <PageLoadingState size="compact" />
      ) : sources.length === 0 ? (
        <p className="py-3 text-center text-sm text-txt-3">{t("contentLibrary.noContent")}</p>
      ) : (
        <ul className="max-h-72 space-y-1.5 overflow-y-auto">
          {sources.map((source) => {
            const selected = selectedKeys.has(referenceKey({ contentType, contentId: source.id }));
            return (
              <li key={source.id} className="flex items-center gap-3 rounded-lg border border-(--tapiz-card-border) py-1.5 pr-1.5 pl-3">
                <span className="min-w-0 flex-1 truncate text-sm text-txt-1">{source.title}</span>
                <Button variant="secondary" size="sm" icon={selected ? <Check size={14} /> : <Plus size={14} />} disabled={selected} onClick={() => onAdd(source)}>
                  {selected ? t("contentLibrary.added") : t("contentLibrary.addItem")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
