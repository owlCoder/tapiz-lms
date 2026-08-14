import { BarChart, Surface } from "@tapizlabs/ui";
import type { AssessmentBlueprint } from "@tapizlabs/sdk/exams";

interface AssessmentBlueprintSummaryProps {
  blueprint: AssessmentBlueprint;
  title: string;
  labels: {
    outcomes: string;
    topics: string;
    difficulty: string;
    outcome: string;
    topic: string;
    questions: string;
    points: string;
    unspecified: string;
    summary: (questionCount: number, points: number) => string;
    difficulties: Record<"unspecified" | "easy" | "medium" | "hard", string>;
  };
}

export function AssessmentBlueprintSummary({ blueprint, title, labels }: AssessmentBlueprintSummaryProps) {
  return (
    <Surface padding="md" className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <BarChart size={16} />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-txt-1">{title}</h3>
          <p className="text-xs text-txt-3">
            {labels.summary(blueprint.totalQuestions, blueprint.totalPoints)}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {[
          [labels.outcomes, blueprint.outcomes],
          [labels.topics, blueprint.topics],
          [labels.difficulty, blueprint.difficulties],
        ].map(([label, buckets]) => (
          <div key={label as string} className="rounded-xl border border-border/55 bg-surface-subtle p-3">
            <p className="text-xs font-semibold text-txt-2">{label as string}</p>
            <div className="mt-2 space-y-2">
              {(buckets as AssessmentBlueprint["outcomes"]).map((bucket) => (
                <div key={bucket.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate text-txt-2">{label === labels.difficulty ? labels.difficulties[bucket.key as keyof typeof labels.difficulties] ?? bucket.key : bucket.key}</span>
                  <span className="shrink-0 font-medium text-txt-1">{bucket.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/55">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-surface-subtle text-txt-3">
            <tr>
              <th className="px-3 py-2 font-medium">{labels.outcome}</th>
              <th className="px-3 py-2 font-medium">{labels.topic}</th>
              <th className="px-3 py-2 font-medium">{labels.difficulty}</th>
              <th className="px-3 py-2 text-right font-medium">{labels.questions}</th>
              <th className="px-3 py-2 text-right font-medium">{labels.points}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/45 text-txt-2">
            {blueprint.matrix.map((cell) => (
              <tr key={`${cell.outcome ?? ""}:${cell.topic ?? ""}:${cell.difficulty}`}>
                <td className="px-3 py-2">{cell.outcome ?? labels.unspecified}</td>
                <td className="px-3 py-2">{cell.topic ?? labels.unspecified}</td>
                <td className="px-3 py-2">{labels.difficulties[cell.difficulty]}</td>
                <td className="px-3 py-2 text-right">{cell.questionCount}</td>
                <td className="px-3 py-2 text-right">{cell.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Surface>
  );
}
