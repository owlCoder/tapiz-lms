import { useTranslation } from "react-i18next";
import { Input } from "@tapizlabs/ui";
import { LazyPostEditor } from "../LazyPostEditor";
import { POST_LABEL_CLASSNAME } from "./constants";

interface PostFormFieldsProps {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
}

export function PostFormFields({ title, content, onTitleChange, onContentChange }: PostFormFieldsProps) {
  const { t } = useTranslation("subjects");

  return (
    <>
      <label className="flex flex-col gap-1.5">
        <span className={POST_LABEL_CLASSNAME}>{t("posts.titleLabel")}</span>
        <Input value={title} onChange={(event) => onTitleChange(event.target.value)} placeholder={t("posts.titlePlaceholder")} required />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className={POST_LABEL_CLASSNAME}>{t("posts.contentLabel")}</span>
        <LazyPostEditor content={content} onChange={onContentChange} placeholder={t("posts.contentPlaceholder")} />
      </div>
    </>
  );
}
