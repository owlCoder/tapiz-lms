import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avatar, BaseModal, Button, Check, EmptyState, Info, Select, ToggleGroup, Users, X } from "@tapizlabs/ui";
import { useSubjectAssistants } from "../../subjects";
import { useToast } from "../../../shared/hooks/useToast";
import { useFormShares, useShareForm, useUnshareForm } from "../hooks/useFormQueries";
import type { FormSharePermission } from "../models/Form";

interface Props {
  formId: number;
  /** The form's subject; recipients must be its assistants. Null when the form has no subject. */
  subjectId: number | null;
  /** Excluded from the recipient list (the current owner). */
  ownerAssistantId: number;
  onClose: () => void;
}

/** Owner-only dialog: share a form (view/edit) with assistants of its subject and manage existing shares. */
export function FormShareDialog({ formId, subjectId, ownerAssistantId, onClose }: Props) {
  const { t } = useTranslation("forms");
  const { showToast } = useToast();
  const { data: members = [] } = useSubjectAssistants(subjectId);
  const { data: shares = [] } = useFormShares(formId);
  const shareMut = useShareForm(formId);
  const unshareMut = useUnshareForm(formId);

  const [assistantId, setAssistantId] = useState<number | null>(null);
  const [permission, setPermission] = useState<FormSharePermission>("view");

  const sharedIds = new Set(shares.map((share) => share.assistantId));
  const candidates = members.filter((member) => member.id !== ownerAssistantId && !sharedIds.has(member.id));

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
      isOpen
      onClose={onClose}
      title={t("share.title")}
      subtitle={t("share.subtitle")}
      icon={<Users size={20} />}
      footer={<Button type="button" variant="secondary" icon={<X size={14} />} onClick={onClose}>{t("share.cancel")}</Button>}
    >
      {subjectId == null ? (
        <EmptyState size="compact" surface={false} icon={<Info size={20} />} title={t("share.noSubjectTitle")} description={t("share.noSubject")} />
      ) : (
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-txt-3">{t("share.member")}</span>
            <Select value={assistantId ?? ""} onChange={(event) => setAssistantId(Number(event.target.value) || null)}>
              <option value="">{t("share.choose")}</option>
              {candidates.map((member) => (
                <option key={member.id} value={member.id}>{member.firstName} {member.lastName} · {member.email}</option>
              ))}
            </Select>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
              value={permission}
              onChange={(value) => setPermission(value as FormSharePermission)}
              options={[{ value: "view", label: t("share.view") }, { value: "edit", label: t("share.edit") }]}
            />
            <Button type="button" variant="primary" size="sm" className="ml-auto" icon={<Check size={14} />} loading={shareMut.isPending} disabled={assistantId == null} onClick={() => void submit()}>
              {t("share.confirm")}
            </Button>
          </div>

          <section>
            <h3 className="mb-1.5 text-sm font-semibold text-txt-1">{t("share.sharedWith")}</h3>
            {shares.length === 0 ? (
              <EmptyState size="inline" surface={false} icon={<Users size={18} />} title={t("share.empty")} />
            ) : (
              <ul className="overflow-hidden rounded-[10px] border border-border">
                {shares.map((share) => (
                  <li key={share.assistantId} className="flex items-center gap-3 border-t border-border px-3 py-2 first:border-t-0">
                    <Avatar size="sm" name={`${share.firstName} ${share.lastName}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-txt-1">{share.firstName} {share.lastName}</p>
                      <p className="text-xs text-txt-3">{t(`share.${share.permission}`)}</p>
                    </div>
                    <Button type="button" variant="ghost" size="sm" icon={<X size={14} />} loading={unshareMut.isPending} onClick={() => void remove(share.assistantId)}>
                      {t("share.remove")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </BaseModal>
  );
}
