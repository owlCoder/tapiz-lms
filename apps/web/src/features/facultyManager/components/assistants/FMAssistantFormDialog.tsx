import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Button, Check, FormError, Input, Select, UserPlus, Users, X } from "@tapizlabs/ui";
import { facultyManagerService } from "@tapizlabs/sdk/faculty-manager";
import {
  EMPTY_FM_ASSISTANT_CREATE,
  type FMAssistantRow,
  type FMChairOption,
  type FMDeptOption,
} from "./fmAssistantFormTypes";

interface FMAssistantFormDialogProps {
  /** Null creates a new account. */
  assistant: FMAssistantRow | null;
  onClose: () => void;
}

/** Create or edit one teaching account of the faculty. Mounted only while open. */
export function FMAssistantFormDialog({ assistant, onClose }: FMAssistantFormDialogProps) {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [form, setForm] = useState(() =>
    assistant
      ? {
          firstName: assistant.firstName,
          lastName: assistant.lastName,
          email: assistant.email,
          password: "",
          departmentId: assistant.departmentId != null ? String(assistant.departmentId) : "",
          chairId: assistant.chairId != null ? String(assistant.chairId) : "",
        }
      : EMPTY_FM_ASSISTANT_CREATE,
  );

  const { data: departments = [] } = useQuery<FMDeptOption[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
  });

  const departmentId = form.departmentId ? Number(form.departmentId) : null;
  const { data: chairs = [], isLoading: chairsLoading } = useQuery<FMChairOption[]>({
    queryKey: ["fm", "chairs", departmentId],
    queryFn: () => facultyManagerService.getChairs(departmentId!).then((r) => r.data),
    enabled: !!departmentId,
  });

  const save = useMutation({
    mutationFn: async () => {
      const base = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        departmentId,
        chairId: form.chairId ? Number(form.chairId) : null,
      };
      if (assistant) await facultyManagerService.updateAssistant(assistant.id, base);
      else await facultyManagerService.createAssistant({ ...base, password: form.password });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "assistants"] });
      onClose();
    },
  });

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    save.mutate();
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      icon={assistant ? <Users size={18} /> : <UserPlus size={18} />}
      title={assistant ? `${assistant.firstName} ${assistant.lastName}` : t("fm.assistantForm.sectionTitle")}
      subtitle={t("fm.assistantForm.subtitle")}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{t("fm.assistantForm.cancel")}</Button>
          <Button variant="primary" icon={<Check size={14} />} onClick={() => submit()} loading={save.isPending}>
            {assistant ? t("departments.saveLabel") : t("fm.assistantForm.create")}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-txt-2">
          {t("fm.assistantForm.firstName")}
          <Input className="mt-1.5" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold text-txt-2">
          {t("fm.assistantForm.lastName")}
          <Input className="mt-1.5" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold text-txt-2 sm:col-span-2">
          {t("fm.assistantForm.email")}
          <Input type="email" className="mt-1.5" value={form.email} placeholder="email@example.com" onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        {assistant ? null : (
          <label className="block text-xs font-semibold text-txt-2 sm:col-span-2">
            {t("fm.assistantForm.password")}
            <Input type="password" className="mt-1.5" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
        )}
        <label className="block text-xs font-semibold text-txt-2">
          {t("fm.assistantForm.department")}
          <Select className="mt-1.5 w-full" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value, chairId: "" })}>
            <option value="">{t("fm.assistantForm.noAssigned")}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}{d.shortName ? ` (${d.shortName})` : ""}</option>
            ))}
          </Select>
        </label>
        <label className="block text-xs font-semibold text-txt-2">
          {t("fm.assistantForm.chair")}
          <Select className="mt-1.5 w-full" value={form.chairId} disabled={!departmentId || chairsLoading} onChange={(e) => setForm({ ...form, chairId: e.target.value })}>
            <option value="">{t("fm.assistantForm.noAssigned")}</option>
            {chairs.map((chair) => (
              <option key={chair.id} value={chair.id}>{chair.name}{chair.shortName ? ` (${chair.shortName})` : ""}</option>
            ))}
          </Select>
        </label>
        <div className="sm:col-span-2">
          <FormError message={save.isError ? t("fm.assistantForm.createError") : null} />
        </div>
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
