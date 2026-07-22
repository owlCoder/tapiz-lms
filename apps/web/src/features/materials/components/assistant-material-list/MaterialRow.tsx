import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MaterialForm } from "../material-form";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { MaterialPublicLinkDialog } from "../MaterialPublicLinkDialog";
import { DeferredPanel } from "../../../../shared/components/overlays/DeferredPanel";
import { LIST_ROW_PADDING_CLASSNAME, LIST_ROW_SHELL_CLASSNAME } from "../../../../shared/components/ui/listRowStyles";
import { ActionMenu } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { materialService } from "@tapizlabs/sdk/materials";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import type { MaterialDetailDto } from "../../models/MaterialDetailDto";
import type { MaterialRowProps } from "./types";
import { timeAgo } from "./utils";
import { dateLocale } from "../../../../utils/date";

export function MaterialRow({
  material,
  isEditing,
  isFirst,
  isLast,
  subjectId,
  invalidateKey,
  folderSuggestions,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: MaterialRowProps) {
  const { t } = useTranslation("subjects");
  const [editMaterial, setEditMaterial] = useState<MaterialDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [showPublicLink, setShowPublicLink] = useState(false);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const locale = dateLocale();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("materials.uploadError")), false);
    }
  };

  const handleStartEdit = async () => {
    setLoadingEdit(true);
    try {
      const response = await materialService.get(material.id);
      setEditMaterial(response.data);
      onStartEdit();
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDone = () => {
    setEditMaterial(null);
    onCancelEdit();
  };

  return (
    <div className={`${LIST_ROW_SHELL_CLASSNAME} min-h-56`}>
      <Icon.Layers aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-start ${LIST_ROW_PADDING_CLASSNAME}`}>
        <div className="shrink-0 self-start pt-1 flex flex-col gap-1">
          <button
            type="button"
            disabled={isFirst}
            onClick={onMoveUp}
            className="rounded p-0.5 transition-opacity duration-150 hover:opacity-70 disabled:opacity-25"
            title={t("materials.moveUp")}
          >
            <Icon.ChevronUp size={13} className="text-txt-4" />
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={onMoveDown}
            className="rounded p-0.5 transition-opacity duration-150 hover:opacity-70 disabled:opacity-25"
            title={t("materials.moveDown")}
          >
            <Icon.ChevronDown size={13} className="text-txt-4" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
            <Icon.Layers size={19} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-base font-semibold text-txt-1 group-hover:text-primary-300">{material.title}</span>

            {material.description && (
              <p className="line-clamp-2 text-sm leading-relaxed text-txt-3">{material.description}</p>
            )}

            <div className="mt-1 grid grid-cols-2 gap-2 text-xs text-txt-3">
              <span className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                <Icon.Clock size={13} className="text-primary-300" />
                {timeAgo(material.createdAt)}
              </span>
              <span className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                <Icon.FileText size={13} className="text-primary-300" />
                {t("materials.item_other", { count: material.attachmentCount })}
              </span>
              {material.publishAt && new Date(material.publishAt) > new Date() && (
                <span className="col-span-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-signal-400/25 bg-signal-400/8 px-3 py-2 text-xs font-semibold text-signal-400">
                  <Icon.Calendar size={13} />
                  {t("materials.scheduled")} &middot;{" "}
                  {new Date(material.publishAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>

            {material.attachments.length > 0 && (
              <div className="mt-1">
                <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        <div className="relative shrink-0 self-start pl-9 sm:pl-0" onClick={(event) => event.stopPropagation()}>
          <ActionMenu
            label={t("materials.actions")}
            icon={<Icon.Gear size={12} />}
            items={[
              {
                key: "edit",
                label: t("materials.edit"),
                icon: <Icon.Edit size={14} />,
                loading: loadingEdit,
                onSelect: handleStartEdit,
              },
              {
                key: "public-link",
                label: t("materials.publicLink.button"),
                icon: <Icon.ExternalLink size={14} />,
                onSelect: () => setShowPublicLink(true),
              },
              {
                key: "delete",
                label: t("materials.delete"),
                icon: <Icon.Trash size={14} />,
                danger: true,
                onSelect: onDelete,
              },
            ]}
          />
        </div>

        <DeferredPanel value={showPublicLink || null}>
          {(_value, open) => (
            <MaterialPublicLinkDialog materialId={material.id} isOpen={open} onClose={() => setShowPublicLink(false)} />
          )}
        </DeferredPanel>
      </div>

      <DeferredPanel value={isEditing ? editMaterial : null}>
        {(mat, open) => (
          <MaterialForm
            subjectId={subjectId}
            material={mat}
            isOpen={open}
            onDone={handleDone}
            onCancel={handleDone}
            invalidateKey={invalidateKey}
            folderSuggestions={folderSuggestions}
          />
        )}
      </DeferredPanel>
    </div>
  );
}
