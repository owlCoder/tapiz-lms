import { useTranslation } from "react-i18next";
import { MATERIAL_INPUT_CLASSNAME, MATERIAL_LABEL_CLASSNAME } from "./constants";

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
  const { t } = useTranslation("subjects");

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={MATERIAL_LABEL_CLASSNAME}>{t("materials.labelTitle")} *</label>
        <input
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder={t("materials.titlePlaceholder")}
          className={MATERIAL_INPUT_CLASSNAME}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={MATERIAL_LABEL_CLASSNAME}>{t("materials.labelDesc")}</label>
        <textarea
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder={t("materials.descPlaceholder")}
          rows={2}
          className={`${MATERIAL_INPUT_CLASSNAME} resize-none`}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={MATERIAL_LABEL_CLASSNAME}>{t("materials.labelFolder")}</label>
        <input
          type="text"
          list="folder-suggestions"
          value={folder}
          onChange={(event) => onFolderChange(event.target.value)}
          placeholder={t("materials.tagsPlaceholder")}
          className={MATERIAL_INPUT_CLASSNAME}
        />
        {folderSuggestions.length > 0 && (
          <datalist id="folder-suggestions">
            {folderSuggestions.map((folderName) => (
              <option key={folderName} value={folderName} />
            ))}
          </datalist>
        )}
      </div>
    </>
  );
}

