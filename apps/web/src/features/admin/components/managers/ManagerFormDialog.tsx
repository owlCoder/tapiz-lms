import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Button, Check, FormError, Input, Select, UserPlus, Users, X } from "@tapizlabs/ui";
import { adminService } from "@tapizlabs/sdk/admin";
import { useFacultiesByUniversity, useUniversities } from "../../hooks";
import { EMPTY_CREATE } from "./managerFormDefaults";
import type { FacultyManager } from "./managerTypes";

interface ManagerFormDialogProps {
  /** Null creates a new account. */
  manager: FacultyManager | null;
  onClose: () => void;
}

/** Create or edit the account of a person in charge of a faculty. Mounted only while open. */
export function ManagerFormDialog({ manager, onClose }: ManagerFormDialogProps) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [form, setForm] = useState(() => (manager ? { ...EMPTY_CREATE, firstName: manager.firstName, lastName: manager.lastName, email: manager.email } : EMPTY_CREATE));
  const { data: universities = [] } = useUniversities();
  const { data: faculties = [] } = useFacultiesByUniversity(form.universityId || null);

  const save = useMutation({
    mutationFn: async () => {
      const person = { firstName: form.firstName, lastName: form.lastName, email: form.email };
      if (manager) await adminService.updateFacultyManager(manager.id, person);
      else await adminService.createFacultyManager({ ...person, facultyId: Number(form.facultyId), password: form.password });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] });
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
      icon={manager ? <Users size={18} /> : <UserPlus size={18} />}
      title={manager ? t("shared.actions.edit") : t("shared.forms.newManager")}
      subtitle={manager ? `${manager.firstName} ${manager.lastName}` : undefined}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{tc("common.cancel")}</Button>
          <Button icon={<Check size={14} />} onClick={() => submit()} loading={save.isPending}>
            {manager ? tc("common.save") : t("shared.actions.create")}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {manager ? null : (
          <>
            <label className="block text-xs font-semibold text-txt-2">
              {t("shared.fields.university")}
              <Select className="mt-1.5 w-full" value={form.universityId} onChange={(e) => setForm({ ...form, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
                <option value="">{t("shared.options.selectUniversity")}</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} - {u.name}</option>)}
              </Select>
            </label>
            <label className="block text-xs font-semibold text-txt-2">
              {t("shared.fields.faculty")}
              <Select className="mt-1.5 w-full" value={form.facultyId} disabled={!form.universityId} onChange={(e) => setForm({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                <option value="">{t("shared.options.selectFaculty")}</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>)}
              </Select>
            </label>
          </>
        )}
        <label className="block text-xs font-semibold text-txt-2">
          {t("shared.fields.firstName")}
          <Input className="mt-1.5" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold text-txt-2">
          {t("shared.fields.lastName")}
          <Input className="mt-1.5" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </label>
        <label className="block text-xs font-semibold text-txt-2 sm:col-span-2">
          {t("shared.fields.email")}
          <Input type="email" className="mt-1.5" placeholder="email@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        {manager ? null : (
          <label className="block text-xs font-semibold text-txt-2 sm:col-span-2">
            {t("shared.fields.password")}
            <Input type="password" autoComplete="new-password" className="mt-1.5" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
        )}
        <div className="sm:col-span-2">
          <FormError message={save.isError ? t("shared.errors.createErrorCheck") : null} />
        </div>
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
