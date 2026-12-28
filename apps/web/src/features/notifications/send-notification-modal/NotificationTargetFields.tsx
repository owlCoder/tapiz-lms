import { useQuery } from "@tanstack/react-query";
import { Bell, ClipboardCheck, Clock, FileText, GraduationCap, Select } from "@stative/ui";
import type { NotificationCategory } from "@stative/sdk/contracts";
import { practicalService } from "@stative/sdk/knowledge";
import { officeHoursService } from "@stative/sdk/office-hours";
import { scoreSheetService } from "@stative/sdk/score-sheets";
import { examService } from "@stative/sdk/exams";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";

const categories: { id: NotificationCategory; icon: typeof Bell }[] = [
  { id: "GENERAL", icon: Bell },
  { id: "GRADES", icon: GraduationCap },
  { id: "ASSIGNMENTS", icon: ClipboardCheck },
  { id: "OFFICE_HOURS", icon: Clock },
  { id: "EXAMS", icon: FileText },
];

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
  const { t } = useNamespace(["settings", "notifications"]);
  const needsTarget = category !== "GENERAL";
  const { data: options = [], isLoading } = useQuery({
    queryKey: ["notification-target-options", subjectId, category],
    queryFn: () => targetQuery(subjectId, category),
    enabled: needsTarget && subjectId > 0,
  });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-txt-2">{t("notifications:modal.categoryLabel")}</p>
        <div className="flex flex-wrap gap-1.5">
          {categories.map(({ id, icon: Icon }) => (
            <FilterChip key={id} icon={<Icon size={13} />} label={t(`notifications.categories.items.${id}.label`)} active={category === id} onClick={() => onCategoryChange(id)} />
          ))}
        </div>
      </div>
      {needsTarget ? (
        <label className="block text-xs font-semibold text-txt-2">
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
