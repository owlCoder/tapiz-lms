import { Layers } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FilterChip } from "../../../../shared/components/ui/FilterChip";

interface MaterialFormFieldsProps {
  title: string;
  description: string;
  folder: string;
  folderSuggestions: string[];
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onFolderChange: (value: string) => void;
}

export function MaterialFormFields({
  title,
  description,
  folder,
  folderSuggestions,
  onTitleChange,
  onDescriptionChange,
  onFolderChange,
}: MaterialFormFieldsProps) {
  const { t } = useNamespace("subjects");

  return (
    <>
      <label className="block">
        <span className="label">{t("materials.labelTitle")}</span>
        <input type="text" value={title} onChange={(event) => onTitleChange(event.target.value)} placeholder={t("materials.titlePlaceholder")} className="input-field" />
      </label>

      <label className="block">
        <span className="label">{t("materials.labelDesc")}</span>
        <textarea value={description} onChange={(event) => onDescriptionChange(event.target.value)} placeholder={t("materials.descPlaceholder")} rows={3} className="input-field resize-none" />
      </label>

      <div>
        <label className="block">
          <span className="label">{t("materials.labelFolder")}</span>
          <input type="text" value={folder} onChange={(event) => onFolderChange(event.target.value)} placeholder={t("materials.tagsPlaceholder")} className="input-field" />
        </label>
        {folderSuggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {folderSuggestions.map((name) => (
              <FilterChip key={name} icon={<Layers size={13} />} label={name} active={folder === name} onClick={() => onFolderChange(folder === name ? "" : name)} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
