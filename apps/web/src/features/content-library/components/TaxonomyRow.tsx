import { useState } from "react";
import type { ContentLibraryTaxonomy } from "@tapizlabs/sdk/content-library";
import { Button, Check, Edit, Folder, Tag, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface TaxonomyRowProps {
  taxonomy: ContentLibraryTaxonomy;
  pending: boolean;
  onRename: (name: string) => void;
  onArchive: () => void;
}

/** One tag or category, renamed in place. */
export function TaxonomyRow({ taxonomy, pending, onRename, onArchive }: TaxonomyRowProps) {
  const { t } = useNamespace(["contentLibrary", "common"]);
  /** `null` while not being renamed. */
  const [name, setName] = useState<string | null>(null);
  const save = () => {
    if (!name?.trim()) return;
    onRename(name.trim());
    setName(null);
  };

  return (
    <li className="flex min-h-12 items-center gap-2 rounded-lg border border-(--tapiz-card-border) py-1 pr-1 pl-3">
      {taxonomy.kind === "category" ? <Folder size={15} className="shrink-0 text-txt-3" /> : <Tag size={15} className="shrink-0 text-txt-3" />}
      {name === null ? (
        <>
          <span className="min-w-0 flex-1 truncate text-sm text-txt-1">{taxonomy.name}</span>
          <span className="shrink-0 text-xs text-txt-4">{t(`contentLibrary.taxonomy.${taxonomy.kind}`)}</span>
          <Button variant="ghost" size="sm" icon={<Edit size={14} />} aria-label={t("contentLibrary.taxonomy.rename")} onClick={() => setName(taxonomy.name)} />
          <Button variant="ghost" size="sm" icon={<Trash size={14} />} aria-label={t("contentLibrary.archive")} disabled={pending} onClick={onArchive} />
        </>
      ) : (
        <>
          <input
            autoFocus
            className="input-field min-w-0 flex-1"
            aria-label={t("contentLibrary.taxonomy.rename")}
            value={name}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") save(); }}
          />
          <Button variant="ghost" size="sm" icon={<Check size={15} />} aria-label={t("common:common.save")} disabled={!name.trim() || pending} onClick={save} />
          <Button variant="ghost" size="sm" icon={<X size={15} />} aria-label={t("common:common.cancel")} onClick={() => setName(null)} />
        </>
      )}
    </li>
  );
}
