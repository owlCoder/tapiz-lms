import { useTranslation } from "react-i18next";
import { LazyPostEditor } from "../LazyPostEditor";
import { POST_INPUT_CLASSNAME, POST_LABEL_CLASSNAME } from "./constants";

interface PostFormFieldsProps {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
}

export function PostFormFields({
  title,
  content,
  onTitleChange,
  onContentChange,
}: PostFormFieldsProps) {
  const { t } = useTranslation("subjects");

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className={POST_LABEL_CLASSNAME}>{t("posts.titleLabel")} *</label>
        <input
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder={t("posts.titlePlaceholder")}
          className={POST_INPUT_CLASSNAME}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={POST_LABEL_CLASSNAME}>{t("posts.contentLabel")} *</label>
        <LazyPostEditor content={content} onChange={onContentChange} placeholder={t("posts.contentPlaceholder")} />
      </div>
    </>
  );
}

