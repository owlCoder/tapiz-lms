import { useQuery } from "@tanstack/react-query";
import { Select } from "@tapizlabs/ui";
import type { NotificationCategory } from "@tapizlabs/sdk/contracts";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import { officeHoursService } from "@tapizlabs/sdk/office-hours";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { examService } from "@tapizlabs/sdk/exams";
import { useNamespace } from "../../../i18n/useNamespace";

const categories: NotificationCategory[] = ["GENERAL", "GRADES", "ASSIGNMENTS", "OFFICE_HOURS", "EXAMS"];

interface NotificationTargetFieldsProps {
  subjectId: number;
  category: NotificationCategory;
  targetId: string;
  onCategoryChange: (category: NotificationCategory) => void;
  onTargetIdChange: (targetId: string) => void;
}

interface TargetOption {
  id: number;
  label: string;
}

function targetQuery(subjectId: number, category: NotificationCategory): Promise<TargetOption[]> {
  switch (category) {
    case "GRADES":
      return scoreSheetService.list(subjectId).then((response) => response.data.map((sheet) => ({ id: sheet.id, label: sheet.name })));
    case "ASSIGNMENTS":
      return practicalService.list(subjectId).then((response) => response.data.map((activity) => ({ id: activity.id, label: activity.title })));
    case "OFFICE_HOURS":
      return officeHoursService.listBySubject(subjectId).then((response) => response.data.map((slot) => ({
        id: slot.id,
        label: `${new Date(slot.startsAt).toLocaleString()}${slot.location ? ` · ${slot.location}` : ""}`,
      })));
    case "EXAMS":
      return examService.listTerms(subjectId).then((response) => response.data.map((term) => ({
        id: term.id,
        label: `${term.name} · ${new Date(term.examAt).toLocaleString()}`,
      })));
    default:
      return Promise.resolve([]);
  }
}

/** Subject-scoped entity selection. Only an allow-listed entity id can enter the payload. */
export function NotificationTargetFields({ subjectId, category, targetId, onCategoryChange, onTargetIdChange }: NotificationTargetFieldsProps) {
  const { t } = useNamespace("settings");
  const needsTarget = category !== "GENERAL";
  const { data: options = [], isLoading } = useQuery({
    queryKey: ["notification-target-options", subjectId, category],
    queryFn: () => targetQuery(subjectId, category),
    enabled: needsTarget && subjectId > 0,
  });

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-2xs font-semibold text-txt-3">
        {t("notifications.categories.title")}
        <Select value={category} className="mt-1.5 w-full" onChange={(event) => onCategoryChange(event.target.value as NotificationCategory)}>
          {categories.map((value) => <option key={value} value={value}>{t(`notifications.categories.items.${value}.label`)}</option>)}
        </Select>
      </label>
      {needsTarget ? (
        <label className="block text-2xs font-semibold text-txt-3">
          {t("notifications.categories.target.label")}
          <Select
            value={targetId}
            className="mt-1.5 w-full"
            disabled={isLoading || options.length === 0}
            onChange={(event) => onTargetIdChange(event.target.value)}
          >
            <option value="">{t("notifications.categories.target.placeholder")}</option>
            {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </Select>
        </label>
      ) : null}
    </div>
  );
}
