import type { ContentCollection, ContentLibraryTaxonomy, ContentReference, CollectionScope } from "@tapizlabs/sdk/content-library";
import { BaseModal, Button, Check, Folder, FolderPlus, FormError, Select, Send, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useCollectionDraft } from "../hooks/useCollectionDraft";
import type { SaveCollectionDraftInput } from "../hooks/useContentLibrary";
import { useContentTypeLabels } from "../hooks/useContentTypeLabels";
import { referenceKey } from "../models/content";
import { CollectionReferenceRow } from "./CollectionReferenceRow";
import { CollectionSourcePicker } from "./CollectionSourcePicker";

interface CollectionDialogProps {
  /** `null` for a new collection. */
  collection: ContentCollection | null;
  subjects: { id: number; name: string; code: string }[];
  taxonomies: ContentLibraryTaxonomy[];
  registeredReferences: ContentReference[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: SaveCollectionDraftInput) => void;
}

export function CollectionDialog({ collection, subjects, taxonomies, registeredReferences, saving, error, onClose, onSubmit }: CollectionDialogProps) {
  const { t } = useNamespace(["contentLibrary", "common"]);
  const typeLabels = useContentTypeLabels();
  const draft = useCollectionDraft(collection, registeredReferences, subjects[0]?.id ?? null);
  const submit = (publish: boolean) => {
    if (draft.canSubmit) onSubmit(draft.toInput(publish));
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="2xl"
      closeOnBackdrop={false}
      icon={draft.isEdit ? <Folder size={18} /> : <FolderPlus size={18} />}
      title={draft.isEdit ? t("contentLibrary.editTitle") : t("contentLibrary.createTitle")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("common:common.cancel")}</Button>
          <Button variant="secondary" icon={<Send size={15} />} disabled={saving || !draft.canSubmit || draft.references.length === 0} onClick={() => submit(true)}>
            {t("contentLibrary.savePublish")}
          </Button>
          <Button variant="primary" icon={<Check size={15} />} loading={saving} disabled={!draft.canSubmit} onClick={() => submit(false)}>
            {draft.isEdit ? t("contentLibrary.save") : t("common:common.create")}
          </Button>
        </>
      )}
    >
      <div className="grid gap-5 text-left lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
        <label className="block">
          <span className="label">{t("contentLibrary.name")}</span>
          <input autoFocus className="input-field" value={draft.title} maxLength={200} onChange={(event) => draft.setTitle(event.target.value)} />
        </label>
        <label className="block">
          <span className="label">{t("contentLibrary.description")}</span>
          <textarea className="input-field resize-none" rows={2} maxLength={2000} value={draft.description} onChange={(event) => draft.setDescription(event.target.value)} />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("contentLibrary.filterScope")}</span>
            <Select value={draft.scope} disabled={draft.isEdit} onChange={(event) => draft.changeScope(event.target.value as CollectionScope)} aria-label={t("contentLibrary.filterScope")}>
              <option value="faculty">{t("contentLibrary.scopeFaculty")}</option>
              <option value="subject">{t("contentLibrary.scopeSubject")}</option>
            </Select>
          </label>
          {draft.scope === "subject" && (
            <label className="block">
              <span className="label">{t("contentLibrary.scopeSubject")}</span>
              <Select value={draft.subjectId ?? ""} disabled={draft.isEdit} onChange={(event) => draft.changeSubject(Number(event.target.value) || null)} aria-label={t("contentLibrary.scopeSubject")}>
                <option value="">{t("contentLibrary.chooseSubject")}</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
              </Select>
            </label>
          )}
        </div>

        <section className="space-y-2 border-t border-(--tapiz-card-border) pt-4">
          <h3 className="text-sm font-semibold text-txt-1">{t("contentLibrary.selectedContent")}</h3>
          {draft.references.length === 0 ? (
            <p className="text-sm text-txt-3">{t("contentLibrary.selectedHint")}</p>
          ) : (
            <ul className="space-y-2">
              {draft.references.map((reference, index) => (
                <CollectionReferenceRow
                  key={referenceKey(reference)}
                  title={reference.title}
                  typeLabel={typeLabels[reference.contentType]}
                  taxonomies={taxonomies}
                  selectedTaxonomyIds={reference.taxonomyIds}
                  onToggleTaxonomy={(id) => draft.toggleTaxonomy(index, id)}
                  onRemove={() => draft.remove(index)}
                  onMoveUp={index > 0 ? () => draft.move(index, -1) : undefined}
                  onMoveDown={index < draft.references.length - 1 ? () => draft.move(index, 1) : undefined}
                />
              ))}
            </ul>
          )}
        </section>
        </div>

        <div className="min-w-0 space-y-4">
        <CollectionSourcePicker
          subjects={subjects}
          subjectId={draft.sourceSubjectId}
          subjectLocked={draft.scope === "subject"}
          selectedKeys={new Set(draft.references.map(referenceKey))}
          onSubjectChange={draft.setSourceSubjectId}
          onAdd={draft.add}
        />
        <FormError message={error} />
        </div>
      </div>
    </BaseModal>
  );
}
