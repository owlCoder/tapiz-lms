import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BookOpen, EmptyState } from "@tapizlabs/ui";
import { facultyManagerService } from "@tapizlabs/sdk/faculty-manager";
import { DirectoryFacts } from "../../../../shared/components/ui/directory/DirectoryFacts";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { formatDateLong, formatDateTime } from "../../../../utils/date";
import { useAssistantWorkload } from "../../hooks/useFacultyAnalytics";

interface SubjectListItem {
  id: number;
  name: string;
  code: string;
  academicYear: string;
}

interface AccountDetail {
  lastLoginAt: string | null;
  createdAt: string;
  twoFactorEnabled: boolean;
}

/** What a teaching account does and how it signs in. */
export function FMAssistantProfile({ assistantId, department }: { assistantId: number; department: string }) {
  const { t } = useTranslation("admin");

  const { data: account } = useQuery<AccountDetail>({
    queryKey: ["fm", "assistants", assistantId],
    queryFn: () => facultyManagerService.getAssistant(assistantId).then((r) => r.data),
  });
  const { data: subjects = [], isLoading } = useQuery<SubjectListItem[]>({
    queryKey: ["fm", "assistants", assistantId, "subjects"],
    queryFn: () => facultyManagerService.getAssistantSubjects(assistantId).then((r) => r.data),
  });
  const { data: workload = [] } = useAssistantWorkload();
  const load = workload.find((row) => row.assistantId === assistantId);

  const facts = [
    { label: t("directory.department"), value: department },
    ...(account
      ? [
          { label: t("directory.lastLogin"), value: account.lastLoginAt ? formatDateTime(account.lastLoginAt) : t("directory.never") },
          { label: t("directory.created"), value: formatDateLong(account.createdAt) },
          { label: t("directory.twoFactor"), value: t(account.twoFactorEnabled ? "directory.on" : "directory.off") },
        ]
      : []),
    ...(load
      ? [
          { label: t("directory.sessionsHeld"), value: String(load.sessionCount) },
          { label: t("directory.studentsTaught"), value: String(load.studentCount) },
        ]
      : []),
  ];

  return (
    <>
      <DirectoryFacts facts={facts} />
      <section className="border-b border-(--tapiz-card-border) px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-txt-1">
          <BookOpen size={14} />
          {t("fm.assistants.viewSubjects")}
          {subjects.length > 0 && <span className="text-txt-3 tabular-nums">{subjects.length}</span>}
        </h3>
        {isLoading ? (
          <PageLoadingState size="compact" />
        ) : subjects.length === 0 ? (
          <EmptyState size="compact" surface={false} icon={<BookOpen size={18} />} title={t("fm.assistants.noSubjects")} />
        ) : (
          <ul className="mt-1">
            {subjects.map((subject) => (
              <li key={subject.id} className="border-t border-(--tapiz-card-border) py-2 first:border-t-0">
                <p className="text-sm font-semibold text-txt-1">{subject.name}</p>
                <p className="text-xs text-txt-3">{subject.code} · {subject.academicYear}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
