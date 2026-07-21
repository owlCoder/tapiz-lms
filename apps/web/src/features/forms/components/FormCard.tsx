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

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/forms/${token}`;
    navigator.clipboard.writeText(url);
  };

  return (
    <article
      className="flex min-h-72 flex-col rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-200 [content-visibility:auto] [contain-intrinsic-size:320px] hover:-translate-y-0.5 hover:border-border-hi/80 hover:shadow-md"
      style={{ animation: "var(--animate-fade-in-up)" }}
    >
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Icon.FormIcon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 truncate text-base font-semibold text-txt-1">
              {form.title}
            </h3>
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
              style={form.isActive
                ? { background: "color-mix(in srgb, var(--color-good) 10%, transparent)", color: "var(--color-good)", border: "1px solid color-mix(in srgb, var(--color-good) 25%, transparent)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {form.isActive ? t("card.active") : t("card.inactive")}
            </span>
            {!isOwner && (
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ background: "color-mix(in srgb, var(--color-primary-300) 8%, transparent)", color: "var(--color-primary-300)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 20%, transparent)" }}
              >
                {form.permission === "edit" ? t("share.badgeEdit") : t("share.badgeView")}
              </span>
            )}
          </div>
          {form.description && (
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-txt-3">
              {form.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-border/50 bg-ink-300/35 p-3">
          <span className="flex items-center gap-1.5 text-xs font-medium text-primary-300">
            <Icon.Users size={14} />
            {t("card.responses", { count: form.responses ?? 0 })}
          </span>
        </div>
        <div className="rounded-xl border border-border/50 bg-ink-300/35 p-3">
          <span className="flex items-center gap-1.5 text-xs font-medium text-txt-3">
            <Icon.Calendar size={14} />
            {new Date(form.createdAt).toLocaleDateString(i18n.language)}
          </span>
        </div>
      </div>

      {form.openAt || form.closeAt ? (
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <div className="flex min-h-11 items-center rounded-xl border border-good/20 bg-good/5 px-3 py-2 text-good">
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon.Calendar size={13} />
              <span className="truncate">{t("card.from")} {form.openAt ? formatDt(form.openAt, i18n.language) : "-"}</span>
            </span>
          </div>
          <div className="flex min-h-11 items-center rounded-xl border border-warn/20 bg-warn/5 px-3 py-2 text-warn">
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon.Calendar size={13} />
              <span className="truncate">{t("card.to")} {form.closeAt ? formatDt(form.closeAt, i18n.language) : "-"}</span>
            </span>
          </div>
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
        <Tooltip text={t("card.tooltipLink")}>
          <Button className="h-8 min-h-8" variant="muted-primary" size="xs" icon={<Icon.Copy size={12} />} onClick={() => copyLink(form.publicToken)}>
            {t("card.btnLink")}
          </Button>
        </Tooltip>
        <Tooltip text={t("card.tooltipResponses")}>
          <Button className="h-8 min-h-8" variant="primary" size="xs" icon={<Icon.Table size={12} />} onClick={onResponses}>
            {t("card.btnResponses")}
          </Button>
        </Tooltip>
        <Tooltip text={canEdit ? t("card.tooltipEdit") : t("card.tooltipEditDisabled")}>
          <Button className="h-8 min-h-8" variant="secondary" size="xs" icon={<Icon.Edit size={12} />} onClick={onEdit} disabled={!canEdit}>
            {t("card.btnEdit")}
          </Button>
        </Tooltip>
        <Tooltip text={canToggleActive ? (form.isActive ? t("card.tooltipDeactivate") : t("card.tooltipActivate")) : t("card.tooltipDeactivateDisabled")}>
          <Button
            variant={form.isActive ? "outline-secondary" : "success"}
            size="xs"
            className="h-8 min-h-8"
            icon={form.isActive ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
            onClick={onToggleActive}
            disabled={!canToggleActive}
          >
            {form.isActive ? t("card.btnDeactivate") : t("card.btnActivate")}
          </Button>
        </Tooltip>
        {isOwner && (
          <Tooltip text={t("share.tooltip")}>
            <Button className="h-8 min-h-8" variant="secondary" size="xs" icon={<Icon.Users size={12} />} onClick={onShare}>
              {t("share.btn")}
            </Button>
          </Tooltip>
        )}
        {isOwner && (
          <Tooltip text={t("card.tooltipDelete")}>
            <Button className="h-8 min-h-8" variant="danger" size="xs" icon={<Icon.Trash size={12} />} onClick={onDelete}>
              {t("card.btnDelete")}
            </Button>
          </Tooltip>
        )}
      </div>
    </article>
  );
}
