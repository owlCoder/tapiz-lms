import { ActionMenu, Edit, Ellipsis, FileText, type ActionMenuItem } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { timeAgo } from "../../../../utils/date";
import type { DocumentNodeDto } from "../../models/DocumentDto";

interface DocumentRowProps {
  document: DocumentNodeDto;
  actions: ActionMenuItem[];
  onOpen: () => void;
}

export function DocumentRow({ document, actions, onOpen }: DocumentRowProps) {
  const { t } = useTranslation("documents");
  const title = document.title || t("templates.defaultTitle");
  const access = t(document.permission === "owner" ? "word.accessOwner" : document.permission === "view" ? "access.viewOnlyShort" : "word.accessEdit");

  return (
    <li
      draggable={document.permission === "owner"}
      onDragStart={(event) => event.dataTransfer.setData("application/x-document", String(document.id))}
      className="flex items-center gap-3 border-b border-(--tapiz-card-border) px-2 last:border-b-0 hover:bg-(--tapiz-hover)"
    >
      <button type="button" onClick={onOpen} className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-(--tapiz-accent-soft) text-(--tapiz-accent-text)" aria-hidden="true">
          <FileText size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-txt-1">{title}</span>
            {document.editingByAssistantId != null && <Edit size={12} aria-label={t("status.beingEdited")} className="shrink-0 text-txt-3" />}
          </span>
          <span className="block truncate text-xs text-txt-3 sm:hidden">{timeAgo(document.updatedAt)}</span>
        </span>
        <span className="hidden w-32 shrink-0 truncate text-xs text-txt-3 sm:block">{timeAgo(document.updatedAt)}</span>
        <span className="hidden w-28 shrink-0 truncate text-xs text-txt-3 md:block">{access}</span>
      </button>
      <span className="flex w-8 shrink-0 justify-end">
        {actions.length > 0 && <ActionMenu label={t("gallery.documentActions", { title })} icon={<Ellipsis size={16} />} buttonVariant="ghost" buttonIconOnly items={actions} />}
      </span>
    </li>
  );
}
