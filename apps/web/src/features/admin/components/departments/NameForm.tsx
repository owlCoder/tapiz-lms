import { useTranslation } from "react-i18next";
import { X, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Field } from "../Field";
import { adminInputClass as iS } from "../adminFormStyles";

interface Props {
  title: string;
  form: { name: string; shortName: string };
  onChange: (f: { name: string; shortName: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  borderColor?: string;
}

export function NameForm({ title, form, onChange, onSave, onCancel, isPending, borderColor = "border-primary-300/40" }: Props) {
  const { t } = useTranslation("admin");
  return (
    <div className={`border-2 ${borderColor} bg-ink-200 p-4 space-y-3 animate-fade-in-up`}>
      <p className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4">{title}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("departments.nameLabel")}>
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder={t("departments.nameLabel")} />
        </Field>
        <Field label={t("departments.shortNameLabel")}>
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>{t("departments.cancelLabel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>{t("departments.saveLabel")}</Button>
      </div>
    </div>
  );
}
