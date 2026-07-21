import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { SidePanel } from "@tapizlabs/ui";
import { BookOpen } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { facultyManagerService } from "@tapizlabs/sdk/faculty-manager";
import type { FMAssistantRow } from "./FMAssistantTableRow";

interface SubjectListItem {
  id: number;
  name: string;
  code: string;
  academicYear: string;
  isActive: boolean;
}

interface Props {
  assistant: FMAssistantRow | null;
  onClose: () => void;
}

export function FMAssistantSubjectsModal({ assistant, onClose }: Props) {
  const { t } = useTranslation("admin");

  const { data: subjects = [], isLoading } = useQuery<SubjectListItem[]>({
    queryKey: ["fm", "assistants", assistant?.id, "subjects"],
    queryFn: () => facultyManagerService.getAssistantSubjects(assistant!.id).then((r) => r.data),
    enabled: assistant !== null,
  });

  return (
    <SidePanel
      isOpen={assistant !== null}
      onClose={onClose}
      title={assistant ? `${assistant.firstName} ${assistant.lastName}` : ""}
      icon={<BookOpen size={18} className="text-primary-300" />}
      closeLabel={t("fm.assistantForm.cancel")}
    >
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState message={t("fm.assistants.noSubjects")} />
      ) : (
        <ul className="space-y-2">
          {subjects.map((s) => (
            <li key={s.id} className="rounded-lg border border-border bg-ink-300/40 p-3">
              <p className="font-semibold text-txt-1 text-[13px]">{s.name}</p>
              <p className="text-[12px] text-txt-3">{s.code} · {s.academicYear}</p>
            </li>
          ))}
        </ul>
      )}
    </SidePanel>
  );
}
