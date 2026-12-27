import { Button, Input, Trash } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";
import type { HeaderConfig } from "../../models/DocumentConfig";

const FIELDS = [
  ["universityName", "pdf.university"],
  ["facultyName", "pdf.faculty"],
  ["subjectName", "pdf.subject"],
  ["academicYear", "pdf.academicYear"],
] as const;

interface HeaderSectionProps {
  header: HeaderConfig;
  editable: boolean;
  onChange: (next: HeaderConfig) => void;
}

export function HeaderSection({ header, editable, onChange }: HeaderSectionProps) {
  const { t } = useTranslation("documents");
  const filled = FIELDS.some(([key]) => !!header[key]?.trim());

  return (
    <InspectorSection title={t("pdf.header")} collapsible defaultOpen={false}>
      {FIELDS.map(([key, label]) => (
        <Input
          key={key}
          disabled={!editable}
          placeholder={t(label)}
          aria-label={t(label)}
          value={header[key] ?? ""}
          onChange={(event) => onChange({ ...header, [key]: event.target.value })}
        />
      ))}
      {editable && filled && (
        <Button variant="ghost" size="sm" icon={<Trash size={14} />} onClick={() => onChange({})}>{t("pdf.clearHeader")}</Button>
      )}
    </InspectorSection>
  );
}
