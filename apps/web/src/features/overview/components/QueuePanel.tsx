import { Inbox, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { CountTiles } from "../../../shared/components/ui/days/CountTiles";
import { assistantRoutes } from "../../../app/routing/routeCatalog";

interface QueuePanelProps {
  grading: number;
  todos: number;
  atRisk: number;
}

/** What waits on the teacher, as counts that open the matching page. Grading comes first, on ink. */
export function QueuePanel({ grading, todos, atRisk }: QueuePanelProps) {
  const { t } = useNamespace("dashboard");
  const tiles = [
    { key: "grading", count: grading, to: assistantRoutes.assessmentGrading },
    { key: "atRisk", count: atRisk, to: assistantRoutes.analytics },
    { key: "todos", count: todos, to: assistantRoutes.tasks },
  ].map((tile) => ({ ...tile, label: t(`overview.queue.${tile.key}`, { count: tile.count }) }));

  return (
    <Panel title={t("overview.queue.title")} icon={<Inbox size={17} />}>
      <CountTiles tiles={tiles} />
    </Panel>
  );
}
