import { Inbox, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { CountTiles } from "../../../shared/components/ui/days/CountTiles";
import { openTasks, type StudentEvent } from "../models/events";

interface WaitingPanelProps {
  events: StudentEvent[];
  now: Date;
  exams: { id: number; subjectId: number }[];
  underCondition: { subject: { id: number } }[];
}

/** What waits on the student, as counts that open the matching page. Work to hand in comes first, on ink. */
export function WaitingPanel({ events, now, exams, underCondition }: WaitingPanelProps) {
  const { t } = useNamespace("dashboard");
  const tasks = openTasks(events, now);
  const exam = exams[0];
  const risk = underCondition[0];
  const tiles = [
    { key: "tasks", count: tasks.length, to: tasks[0]?.to ?? "/dashboard/agenda" },
    { key: "exams", count: exams.length, to: exam ? `/dashboard?subjectId=${exam.subjectId}&tab=exams&examId=${exam.id}` : "/dashboard/agenda" },
    { key: "risk", count: underCondition.length, to: risk ? `/dashboard?subjectId=${risk.subject.id}&tab=attendance` : "/dashboard/grades" },
  ].map((tile) => ({ ...tile, label: t(`studentHome.waiting.${tile.key}`, { count: tile.count }) }));

  return (
    <Panel title={t("studentHome.waiting.title")} icon={<Inbox size={17} />}>
      <CountTiles tiles={tiles} />
    </Panel>
  );
}
