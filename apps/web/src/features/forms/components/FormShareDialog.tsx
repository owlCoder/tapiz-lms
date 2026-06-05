import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSubjectAssistants } from "../../subjects";
import { useToast } from "../../../shared/hooks/useToast";
import { useFormShares, useShareForm, useUnshareForm } from "../hooks/useFormQueries";
import type { FormSharePermission } from "../models/Form";

interface Props {
  open: boolean;
  formId: number;
  /** The form's subject; recipients must be its assistants. Null when the form has no subject. */
  subjectId: number | null;
  /** Excluded from the recipient list (the current owner). */
  ownerAssistantId: number;
  onClose: () => void;
}

/** Owner-only dialog: share a form (view/edit) with assistants of its subject and manage existing shares. */
export function FormShareDialog({ open, formId, subjectId, ownerAssistantId, onClose }: Props) {
  const { t } = useTranslation("forms");
  const { showToast } = useToast();
  const { data: members = [] } = useSubjectAssistants(open && subjectId != null ? subjectId : null);
  const { data: shares = [] } = useFormShares(open ? formId : null);
  const shareMut = useShareForm(formId);
  const unshareMut = useUnshareForm(formId);

  const [assistantId, setAssistantId] = useState<number | null>(null);
  const [permission, setPermission] = useState<FormSharePermission>("view");

  const sharedIds = new Set(shares.map((s) => s.assistantId));
  const candidates = members.filter((m) => m.id !== ownerAssistantId && !sharedIds.has(m.id));
  const canShare = assistantId != null && candidates.length > 0;

  const submit = async () => {
    if (assistantId == null) return;
    try {
      await shareMut.mutateAsync({ assistantId, permission });
      showToast(t("share.success"), true);
      setAssistantId(null);
      setPermission("view");
    } catch {
      showToast(t("share.error"), false);
    }
  };

  const remove = async (id: number) => {
    try {
      await unshareMut.mutateAsync(id);
      showToast(t("share.removed"), true);
    } catch {
      showToast(t("share.error"), false);
    }
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={t("share.title")}
      subtitle={t("share.subtitle")}
      icon={<Icon.Users size={18} />}
    >
      <div className="flex flex-col gap-4 p-1">
        {subjectId == null ? (
          <p className="text-xs py-4" style={{ color: "var(--color-warn)" }}>{t("share.noSubject")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{t("share.member")}</label>
              <Select value={assistantId ?? ""} onChange={(e) => setAssistantId(Number(e.target.value) || null)}>
                <option value="">{t("share.choose")}</option>
                {candidates.map((m) => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} · {m.email}</option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{t("share.permission")}</label>
              <Select value={permission} onChange={(e) => setPermission(e.target.value as FormSharePermission)}>
                <option value="view">{t("share.view")}</option>
                <option value="edit">{t("share.edit")}</option>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" icon={<Icon.X size={14} />} onClick={onClose}>{t("share.cancel")}</Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Icon.Users size={14} />}
                loading={shareMut.isPending}
                disabled={!canShare}
                onClick={submit}
              >
                {t("share.confirm")}
              </Button>
            </div>

            <div className="flex flex-col gap-2 pt-3" style={{ borderTop: "1px solid var(--color-border)" }}>
              <span className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{t("share.sharedWith")}</span>
              {shares.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("share.empty")}</p>
              ) : (
                shares.map((s) => (
                  <div key={s.assistantId} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate" style={{ color: "var(--color-txt-2)" }}>
                      {s.firstName} {s.lastName} · {t(`share.${s.permission}`)}
                    </span>
                    <Button
                      variant="outline-danger"
                      size="xs"
                      icon={<Icon.X size={12} />}
                      onClick={() => remove(s.assistantId)}
                      loading={unshareMut.isPending}
                    >
                      {t("share.remove")}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
