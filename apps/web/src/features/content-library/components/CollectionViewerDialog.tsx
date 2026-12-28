import type { ContentCollection, ContentLibraryTaxonomy } from "@stative/sdk/content-library";
import { BaseModal, Button, Folder, X } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { CollectionContents } from "./CollectionContents";

interface CollectionViewerDialogProps {
  collection: ContentCollection;
  taxonomies: ContentLibraryTaxonomy[];
  onClose: () => void;
}

export function CollectionViewerDialog({ collection, taxonomies, onClose }: CollectionViewerDialogProps) {
  const { t } = useNamespace(["contentLibrary", "common"]);

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      icon={<Folder size={18} />}
      title={collection.title}
      subtitle={collection.description ?? undefined}
      footer={<Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("common:common.close")}</Button>}
    >
      <CollectionContents collection={collection} taxonomies={taxonomies} />
    </BaseModal>
  );
}
