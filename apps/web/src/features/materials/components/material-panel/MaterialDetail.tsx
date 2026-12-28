import { materialService } from "@stative/sdk/materials";
import { ActionMenu, Button, ChevronDown, ChevronLeft, ChevronUp, Edit, Ellipsis, ExternalLink, FileText, StatusBadge, Trash } from "@stative/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { useToast } from "../../../../shared/hooks/useToast";
import { dateLocale, timeAgo } from "../../../../utils/date";
import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { materialStatus } from "../utils/materialStatus";

interface MaterialDetailProps {
  material: MaterialSummaryDto;
  opening: boolean;
  onBack: () => void;
  onEdit: () => void;
  onShare: () => void;
  onDelete: () => void;
  /** Missing at the top of its folder. */
  onMoveUp?: () => void;
  /** Missing at the bottom of its folder. */
  onMoveDown?: () => void;
}

const when = (value: string) => new Date(value).toLocaleString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** The selected material as students get it, with what a teacher can do with it. */
export function MaterialDetail({ material, opening, onBack, onEdit, onShare, onDelete, onMoveUp, onMoveDown }: MaterialDetailProps) {
  const { t } = useNamespace("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();
  const status = materialStatus(material);

  const download = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (error) {
      showToast(resolveApiError(error, t("materials.downloadError")), false);
    }
  };

  return (
    <article className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-start gap-3 border-b border-(--tapiz-card-border) p-4">
        <span className="lg:hidden">
          <Button variant="ghost" size="sm" icon={<ChevronLeft size={16} />} aria-label={t("materials.backToList")} title={t("materials.backToList")} onClick={onBack} />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="text-lg font-semibold wrap-break-word text-txt-1">{material.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-txt-3">
            <StatusBadge
              variant={status === "visible" ? "success" : status === "scheduled" ? "warning" : "inactive"}
              label={t(status === "visible" ? "materials.visible" : status === "scheduled" ? "materials.scheduled" : "materials.expired")}
            />
            <span>{material.folder || t("materialsPage.noFolder")}</span>
            <span>{timeAgo(material.createdAt)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" icon={<Edit size={14} />} loading={opening} onClick={onEdit}>{t("materials.edit")}</Button>
          <Button variant="secondary" size="sm" icon={<ExternalLink size={14} />} onClick={onShare}>{t("materials.publicLink.button")}</Button>
          <ActionMenu
            label={t("materials.actions")}
            icon={<Ellipsis size={16} />}
            buttonVariant="ghost"
            buttonIconOnly
            items={[
              ...(onMoveUp ? [{ key: "up", label: t("materials.moveUp"), icon: <ChevronUp size={14} />, onSelect: onMoveUp }] : []),
              ...(onMoveDown ? [{ key: "down", label: t("materials.moveDown"), icon: <ChevronDown size={14} />, onSelect: onMoveDown }] : []),
              { key: "delete", label: t("materials.delete"), icon: <Trash size={14} />, danger: true, onSelect: onDelete },
            ]}
          />
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {material.description && <p className="max-w-prose text-sm whitespace-pre-line text-txt-2">{material.description}</p>}

        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-txt-3">{t("materials.labelFiles")}</h3>
          {material.attachments.length > 0 ? (
            <MaterialAttachmentList attachments={material.attachments} onDownload={(id) => void download(id)} disabled={storageOff} />
          ) : (
            <p className="flex items-center gap-2 text-sm text-txt-4"><FileText size={15} aria-hidden />{t("materials.noFiles")}</p>
          )}
        </section>

        {(material.publishAt || material.expiresAt) && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {material.publishAt && (
              <div>
                <dt className="text-xs font-semibold text-txt-3">{t("materials.publishAtLabel")}</dt>
                <dd className="text-txt-1">{when(material.publishAt)}</dd>
              </div>
            )}
            {material.expiresAt && (
              <div>
                <dt className="text-xs font-semibold text-txt-3">{t("materials.expiresAtLabel")}</dt>
                <dd className="text-txt-1">{when(material.expiresAt)}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </article>
  );
}
