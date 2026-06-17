import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidePanel, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSubjectAssistants } from "../../subjects";
import { useToast } from "../../../shared/hooks/useToast";
import { useFormShares, useShareForm, useUnshareForm } from "../hooks/useFormQueries";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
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
    <SidePanel
      isOpen={open}
      onClose={onClose}
      title={t("share.title")}
      subtitle={t("share.subtitle")}
      icon={<Icon.Users size={18} className="text-primary-300" />}
      closeLabel={t("share.cancel")}
      footer={
        subjectId == null ? undefined : (
          <div className="flex gap-2">
            <Button
              variant="primary"
              fullWidth
              icon={<Icon.Users size={14} />}
              loading={shareMut.isPending}
              disabled={!canShare}
              onClick={submit}
            >
              {t("share.confirm")}
            </Button>
            <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose}>{t("share.cancel")}</Button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {subjectId == null ? (
          <p className="py-4 text-xs text-warn">{t("share.noSubject")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium text-txt-3">{t("share.member")}</label>
              <Select value={assistantId ?? ""} onChange={(e) => setAssistantId(Number(e.target.value) || null)}>
                <option value="">{t("share.choose")}</option>
                {candidates.map((m) => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} · {m.email}</option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium text-txt-3">{t("share.permission")}</label>
              <Select value={permission} onChange={(e) => setPermission(e.target.value as FormSharePermission)}>
                <option value="view">{t("share.view")}</option>
                <option value="edit">{t("share.edit")}</option>
              </Select>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="text-xs font-medium text-txt-3">{t("share.sharedWith")}</span>
              {shares.length === 0 ? (
                <p className="text-xs text-txt-4">{t("share.empty")}</p>
              ) : (
                shares.map((s) => (
                  <div
                    key={s.assistantId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-ink-200 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserInitialsAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-txt-1">{s.firstName} {s.lastName}</p>
                        <p className="truncate text-xs text-txt-3">{t(`share.${s.permission}`)}</p>
                      </div>
                    </div>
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
    </SidePanel>
  );
}
