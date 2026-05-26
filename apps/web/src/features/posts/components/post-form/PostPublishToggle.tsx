import { useTranslation } from "react-i18next";

interface PostPublishToggleProps {
  isPublished: boolean;
  onToggle: () => void;
}

export function PostPublishToggle({ isPublished, onToggle }: PostPublishToggleProps) {
  const { t } = useTranslation("subjects");

  return (
    <label className="flex cursor-pointer select-none items-center gap-2.5 pb-1">
      <div
        className={`relative h-5 w-9 border border-[var(--color-border-hi)] transition-colors duration-150 ${
          isPublished ? "bg-[var(--color-good)]" : "bg-[var(--color-border-hi)]"
        }`}
        onClick={onToggle}
      >
        <div
          className={`absolute top-0.5 h-4 w-4 bg-[var(--color-ink-300)] transition-transform duration-150 ${
            isPublished ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </div>
      <span className="text-sm text-[var(--color-txt-2)]">
        {isPublished ? t("posts.visibleToStudents") : t("posts.draftNotVisible")}
      </span>
    </label>
  );
}

