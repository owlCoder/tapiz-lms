import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSubjectAssistants } from "../../subjects";
import { useToast } from "../../../shared/hooks/useToast";
import type { SharePermission } from "../models/DocumentDto";

interface Props {
  open: boolean;
  subjectId: number;
  /** Excluded from the recipient list (the current owner). */
  ownerAssistantId: number;
  onClose: () => void;
  onShare: (assistantId: number, permission: SharePermission) => Promise<void>;
}

/** Owner-only dialog: pick a member of the same subject + VIEW/EDIT and share a document or folder. */
export function ShareDialog({ open, subjectId, ownerAssistantId, onClose, onShare }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const { data: members = [] } = useSubjectAssistants(open ? subjectId : null);

  const [assistantId, setAssistantId] = useState<number | null>(null);
  const [permission, setPermission] = useState<SharePermission>("view");
  const [busy, setBusy] = useState(false);

  const candidates = members.filter((m) => m.id !== ownerAssistantId);

  const submit = async () => {
    if (assistantId == null) return;
    setBusy(true);
    try {
      await onShare(assistantId, permission);
      showToast(t("share.success"), true);
      onClose();
    } catch {
      showToast(t("share.error"), false);
    } finally {
      setBusy(false);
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
      <div className="flex flex-col gap-3 p-1">
        <label className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{t("share.member")}</label>
        <Select value={assistantId ?? ""} onChange={(e) => setAssistantId(Number(e.target.value) || null)}>
          <option value="">{t("share.choose")}</option>
          {candidates.map((m) => (
            <option key={m.id} value={m.id}>{m.firstName} {m.lastName} · {m.email}</option>
          ))}
        </Select>

        <label className="text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>{t("share.permission")}</label>
        <Select value={permission} onChange={(e) => setPermission(e.target.value as SharePermission)}>
          <option value="view">{t("permission.view")}</option>
          <option value="edit">{t("permission.edit")}</option>
        </Select>

        <div className="flex justify-end gap-2 mt-2">
          <Button variant="secondary" size="sm" icon={<Icon.X size={14} />} onClick={onClose}>{t("actions.cancel")}</Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Icon.Users size={14} />}
            loading={busy}
            disabled={assistantId == null}
            onClick={submit}
          >
            {t("share.confirm")}
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
