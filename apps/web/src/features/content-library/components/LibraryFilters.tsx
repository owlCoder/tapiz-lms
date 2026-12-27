import type { CollectionScope, CollectionState, ContentLibraryTaxonomy, ContentType } from "@tapizlabs/sdk/content-library";
import { useState } from "react";
import { Button, ChevronDown, ChevronUp, SearchInput, Select, SlidersHorizontal, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useContentTypeLabels } from "../hooks/useContentTypeLabels";
import { CONTENT_TYPES } from "../models/content";

export interface LibraryFilterValues {
  search: string;
  state: CollectionState | "";
  scope: CollectionScope | "";
  contentType: ContentType | "";
  taxonomyId: number | null;
}

interface LibraryFiltersProps {
  values: LibraryFilterValues;
  /** Editors also filter by state, scope and tag. */
  full: boolean;
  taxonomies: ContentLibraryTaxonomy[];
  active: boolean;
  onChange: (values: Partial<LibraryFilterValues>) => void;
  onClear: () => void;
}

export function LibraryFilters({ values, full, taxonomies, active, onChange, onClear }: LibraryFiltersProps) {
  const { t } = useNamespace("contentLibrary");
  const typeLabels = useContentTypeLabels();
  const [open, setOpen] = useState(false);
  const chosen = [values.contentType, values.state, values.scope, values.taxonomyId].filter(Boolean).length;

  return (
    <div className="space-y-2 border-b border-(--tapiz-card-border) p-2.5">
      <SearchInput value={values.search} onChange={(search) => onChange({ search })} placeholder={t("contentLibrary.searchPlaceholder")} clearable />
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" icon={<SlidersHorizontal size={14} />} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {t("contentLibrary.filters.title")}{chosen > 0 && ` (${chosen})`}
          {open ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </Button>
        {active && <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={onClear}>{t("contentLibrary.filters.clear")}</Button>}
      </div>
      {open && (
        <div className="space-y-2">
      <div>
        <Select value={values.contentType} onChange={(event) => onChange({ contentType: event.target.value as ContentType | "" })} aria-label={t("contentLibrary.contentType")}>
          <option value="">{t("contentLibrary.allContentTypes")}</option>
          {CONTENT_TYPES.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
        </Select>
      </div>
      {full && (
        <>
          <div>
            <Select value={values.state} onChange={(event) => onChange({ state: event.target.value as CollectionState | "" })} aria-label={t("contentLibrary.filterState")}>
              <option value="">{t("contentLibrary.allStates")}</option>
              <option value="draft">{t("contentLibrary.states.draft")}</option>
              <option value="published">{t("contentLibrary.states.published")}</option>
              <option value="archived">{t("contentLibrary.states.archived")}</option>
            </Select>
          </div>
          <div>
            <Select value={values.scope} onChange={(event) => onChange({ scope: event.target.value as CollectionScope | "" })} aria-label={t("contentLibrary.filterScope")}>
              <option value="">{t("contentLibrary.allScopes")}</option>
              <option value="faculty">{t("contentLibrary.scopeFaculty")}</option>
              <option value="subject">{t("contentLibrary.scopeSubject")}</option>
            </Select>
          </div>
          {taxonomies.length > 0 && (
            <div>
              <Select value={values.taxonomyId ?? ""} onChange={(event) => onChange({ taxonomyId: Number(event.target.value) || null })} aria-label={t("contentLibrary.filterTaxonomy")}>
                <option value="">{t("contentLibrary.allTaxonomies")}</option>
                {taxonomies.map((taxonomy) => <option key={taxonomy.id} value={taxonomy.id}>{taxonomy.name}</option>)}
              </Select>
            </div>
          )}
        </>
      )}
        </div>
      )}
    </div>
  );
}
