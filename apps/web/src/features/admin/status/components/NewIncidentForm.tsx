import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Field } from "../../components/Field";
import { adminInputClass as iS } from "../../components/adminFormStyles";
import { adminService } from "../../services/adminService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Check, X } from "../../../../shared/components/icons";
import type { Severity } from "../types";

interface NewIncidentFormProps {
  onClose: () => void;
}

export function NewIncidentForm({ onClose }: NewIncidentFormProps) {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [form, setForm] = useState({ title: "", severity: "minor" as Severity, firstMessage: "" });

  const create = useMutation({
    mutationFn: () =>
      adminService.createIncident({
        title: form.title.trim(),
        severity: form.severity,
        updates: form.firstMessage.trim() ? [{ message: form.firstMessage.trim() }] : [],
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "incidents"] });
      onClose();
    },
  });

  return (
    <div className="p-4 mb-6" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
      <div className="font-mono text-[9px] tracking-widest uppercase mb-3" style={{ color: "var(--color-txt-4)" }}>
        {t("status.newIncident")}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <Field label={t("status.titleField")}>
          <input
            className={iS}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder={t("status.titlePlaceholder")}
          />
        </Field>
        <Field label={t("status.severity")}>
          <select className={iS} value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as Severity }))}>
            <option value="minor">Minor</option>
            <option value="major">Major</option>
            <option value="critical">Critical</option>
          </select>
        </Field>
      </div>
      <Field label={t("status.firstMessage")}>
        <input
          className={iS}
          value={form.firstMessage}
          onChange={(e) => setForm((f) => ({ ...f, firstMessage: e.target.value }))}
          placeholder={t("status.firstMessagePlaceholder")}
        />
      </Field>
      <div className="flex gap-2 justify-end mt-3">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onClose}>
          {t("status.cancel")}
        </Button>
        <Button
          variant="primary"
          size="xs"
          icon={<Check size={12} />}
          onClick={() => create.mutate()}
          loading={create.isPending}
          disabled={!form.title.trim()}
        >
          {t("status.create")}
        </Button>
      </div>
    </div>
  );
}
