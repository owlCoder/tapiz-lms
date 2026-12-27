import { useState } from "react";
import type { ContentLibraryTaxonomy, TaxonomyKind } from "@tapizlabs/sdk/content-library";
import { BaseModal, Button, ConfirmDialog, Plus, Select, Tag, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { TaxonomyRow } from "./TaxonomyRow";

interface TaxonomyDialogProps {
  taxonomies: ContentLibraryTaxonomy[];
  pending: boolean;
  onCreate: (input: { kind: TaxonomyKind; name: string }) => void;
  onRename: (id: number, name: string) => void;
  onArchive: (id: number) => void;
  onClose: () => void;
}

/** Tags and categories that content in collections can be marked with. */
export function TaxonomyDialog({ taxonomies, pending, onCreate, onRename, onArchive, onClose }: TaxonomyDialogProps) {
  const { t } = useNamespace(["contentLibrary", "common"]);
  const [kind, setKind] = useState<TaxonomyKind>("tag");
  const [name, setName] = useState("");
  const [archiving, setArchiving] = useState<ContentLibraryTaxonomy | null>(null);
  const create = () => {
    if (!name.trim()) return;
    onCreate({ kind, name: name.trim() });
    setName("");
  };

  return (
    <>
      <BaseModal
        isOpen
        onClose={onClose}
        size="md"
        icon={<Tag size={18} />}
        title={t("contentLibrary.taxonomy.title")}
        subtitle={t("contentLibrary.taxonomy.description")}
        footer={<Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("common:common.close")}</Button>}
      >
        <div className="space-y-4 text-left">
          <div className="flex flex-wrap gap-2">
            <div className="w-36">
              <Select value={kind} aria-label={t("contentLibrary.taxonomy.kind")} onChange={(event) => setKind(event.target.value as TaxonomyKind)}>
                <option value="tag">{t("contentLibrary.taxonomy.tag")}</option>
                <option value="category">{t("contentLibrary.taxonomy.category")}</option>
              </Select>
            </div>
            <input
              className="input-field min-w-40 flex-1"
              value={name}
              maxLength={120}
              placeholder={t("contentLibrary.taxonomy.name")}
              aria-label={t("contentLibrary.taxonomy.name")}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") create(); }}
            />
            <Button variant="primary" icon={<Plus size={15} />} disabled={!name.trim()} loading={pending} onClick={create}>{t("common:common.add")}</Button>
          </div>
          {taxonomies.length === 0 ? (
            <p className="text-sm text-txt-3">{t("contentLibrary.taxonomy.empty")}</p>
          ) : (
            <ul className="space-y-1.5">
              {taxonomies.map((taxonomy) => (
                <TaxonomyRow key={taxonomy.id} taxonomy={taxonomy} pending={pending} onRename={(next) => onRename(taxonomy.id, next)} onArchive={() => setArchiving(taxonomy)} />
              ))}
            </ul>
          )}
        </div>
      </BaseModal>

      {archiving && (
        <ConfirmDialog
          title={t("contentLibrary.taxonomy.archiveConfirm")}
          description={archiving.name}
          confirmLabel={t("contentLibrary.archive")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => {
            onArchive(archiving.id);
            setArchiving(null);
          }}
          onCancel={() => setArchiving(null)}
        />
      )}
    </>
  );
}
