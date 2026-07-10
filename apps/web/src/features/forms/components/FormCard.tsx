import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { Form } from "../models/Form";
import { Tooltip } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

function formatDt(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

interface FormCardProps {
  form: Form;
  isOwner: boolean;
  canEdit: boolean;
  canToggleActive: boolean;
  onEdit: () => void;
  onResponses: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  onShare: () => void;
}

export function FormCard({ form, isOwner, canEdit, canToggleActive, onEdit, onResponses, onToggleActive, onDelete, onShare }: FormCardProps) {
  const { t, i18n } = useTranslation("forms");
  const [deleting, setDeleting] = useState(false);

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/forms/${token}`;
    navigator.clipboard.writeText(url);
  };

  const handleDelete = () => {
    setDeleting(true);
    onDelete();
  };

  return (
    <div className="card flex flex-col gap-3" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className="rounded-md p-2.5 shrink-0"
          style={{ background: "color-mix(in srgb, var(--color-primary-300) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 15%, transparent)" }}
        >
          <Icon.FormIcon size={18} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>
              {form.title}
            </p>
            <span
              className="rounded-full text-[10px] font-semibold px-2 py-0.5 shrink-0"
              style={form.isActive
                ? { background: "color-mix(in srgb, var(--color-good) 10%, transparent)", color: "var(--color-good)", border: "1px solid color-mix(in srgb, var(--color-good) 25%, transparent)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {form.isActive ? t("card.active") : t("card.inactive")}
            </span>
            {!isOwner && (
              <span
                className="rounded-full text-[10px] font-semibold px-2 py-0.5 shrink-0"
                style={{ background: "color-mix(in srgb, var(--color-primary-300) 8%, transparent)", color: "var(--color-primary-300)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 20%, transparent)" }}
              >
                {form.permission === "edit" ? t("share.badgeEdit") : t("share.badgeView")}
              </span>
            )}
          </div>
          {form.description && (
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--color-txt-4)" }}>
              {form.description}
            </p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 flex-wrap text-xs" style={{ color: "var(--color-txt-3)" }}>
        <span className="flex items-center gap-1" style={{ color: "var(--color-primary-300)" }}>
          <Icon.Users size={11} />
          {t("card.responses", { count: form.responses ?? 0 })}
        </span>
        <span>{new Date(form.createdAt).toLocaleDateString(i18n.language)}</span>
        {form.openAt && (
          <span className="flex items-center gap-1" style={{ color: "var(--color-good)" }}>
            <Icon.Calendar size={11} />
            {t("card.from")} {formatDt(form.openAt, i18n.language)}
          </span>
        )}
        {form.closeAt && (
          <span className="flex items-center gap-1" style={{ color: "var(--color-warn)" }}>
            <Icon.Calendar size={11} />
            {t("card.to")} {formatDt(form.closeAt, i18n.language)}
          </span>
        )}
      </div>

      {/* Actions */}
      <div
        className="flex items-center gap-1.5 flex-wrap pt-3"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <Tooltip text={t("card.tooltipLink")}>
          <Button variant="muted-primary" size="xs" icon={<Icon.Copy size={12} />} onClick={() => copyLink(form.publicToken)}>
            {t("card.btnLink")}
          </Button>
        </Tooltip>
        <Tooltip text={t("card.tooltipResponses")}>
          <Button variant="secondary" size="xs" icon={<Icon.Table size={12} />} onClick={onResponses}>
            {t("card.btnResponses")}
          </Button>
        </Tooltip>
        <Tooltip text={canEdit ? t("card.tooltipEdit") : t("card.tooltipEditDisabled")}>
          <Button variant="secondary" size="xs" icon={<Icon.Edit size={12} />} onClick={onEdit} disabled={!canEdit}>
            {t("card.btnEdit")}
          </Button>
        </Tooltip>
        <Tooltip text={canToggleActive ? (form.isActive ? t("card.tooltipDeactivate") : t("card.tooltipActivate")) : t("card.tooltipDeactivateDisabled")}>
          <Button
            variant={form.isActive ? "outline-secondary" : "success"}
            size="xs"
            icon={form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
            onClick={onToggleActive}
            disabled={!canToggleActive}
          >
            {form.isActive ? t("card.btnDeactivate") : t("card.btnActivate")}
          </Button>
        </Tooltip>
        {isOwner && (
          <Tooltip text={t("share.tooltip")}>
            <Button variant="secondary" size="xs" icon={<Icon.Users size={12} />} onClick={onShare}>
              {t("share.btn")}
            </Button>
          </Tooltip>
        )}
        {isOwner && (
          <Tooltip text={t("card.tooltipDelete")}>
            <Button variant="danger" size="xs" icon={<Icon.Trash size={12} />} onClick={handleDelete} loading={deleting}>
              {t("card.btnDelete")}
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
