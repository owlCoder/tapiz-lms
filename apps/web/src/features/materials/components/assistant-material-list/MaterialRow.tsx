import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MaterialForm } from "../material-form";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { MaterialPublicLinkDialog } from "../MaterialPublicLinkDialog";
import { ActionMenu } from "../../../../shared/components/ui/actions/ActionMenu";
import * as Icon from "../../../../shared/components/icons";
import { materialService } from "../../services/materialService";
import { useToast } from "../../../../shared/hooks/useToast";
import type { MaterialDetailDto } from "../../models/MaterialDetailDto";
import type { MaterialRowProps } from "./types";
import { timeAgo } from "./utils";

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
  const { t, i18n } = useTranslation("subjects");
  const [editMaterial, setEditMaterial] = useState<MaterialDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [showPublicLink, setShowPublicLink] = useState(false);
  const { showToast } = useToast();
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch {
      showToast(t("materials.uploadError"), false);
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
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start">
        <div className="shrink-0 self-start pt-0.5 flex flex-col gap-0.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={onMoveUp}
            className="rounded p-0.5 transition-opacity duration-150 hover:opacity-70 disabled:opacity-25"
            title={t("materials.moveUp")}
          >
            <Icon.ChevronUp size={13} className="text-[var(--color-txt-4)]" />
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={onMoveDown}
            className="rounded p-0.5 transition-opacity duration-150 hover:opacity-70 disabled:opacity-25"
            title={t("materials.moveDown")}
          >
            <Icon.ChevronDown size={13} className="text-[var(--color-txt-4)]" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 shrink-0 border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.08)] p-2">
            <Icon.Layers size={14} className="text-[var(--color-primary-300)]" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--color-txt-1)]">{material.title}</span>

            {material.description && (
              <p className="line-clamp-2 text-xs text-[var(--color-txt-3)]">{material.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-txt-4)]">
              <span>{timeAgo(material.createdAt)}</span>
              {material.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {t("materials.item_other", { count: material.attachmentCount })}
                </span>
              )}
              {material.publishAt && new Date(material.publishAt) > new Date() && (
                <span className="inline-flex items-center gap-1 font-mono text-[9px] tracking-[.12em] uppercase px-1.5 py-0.5 bg-signal-400/15 text-signal-400 border border-signal-400/30">
                  {t("materials.scheduled")} &middot;{" "}
                  {new Date(material.publishAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>

            {material.attachments.length > 0 && (
              <div className="mt-0.5">
                <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 self-start pl-9 sm:pl-0" onClick={(event) => event.stopPropagation()}>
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

        {showPublicLink && <MaterialPublicLinkDialog materialId={material.id} onClose={() => setShowPublicLink(false)} />}
      </div>

      {isEditing && editMaterial && (
        <MaterialForm
          subjectId={subjectId}
          material={editMaterial}
          onDone={handleDone}
          onCancel={handleDone}
          invalidateKey={invalidateKey}
          folderSuggestions={folderSuggestions}
          inline
        />
      )}
    </div>
  );
}
