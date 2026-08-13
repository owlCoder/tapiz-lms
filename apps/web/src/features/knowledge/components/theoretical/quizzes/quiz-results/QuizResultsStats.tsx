import { Surface } from "@tapizlabs/ui";

interface QuizResultsStatsProps {
  stats: Array<{ label: string; value: string | number }>;
}

export function QuizResultsStats({ stats }: QuizResultsStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <Surface key={stat.label} radius="xl" padding="md" bordered className="text-center">
          <p className="font-display text-3xl font-bold tabular-nums text-primary-300">{stat.value}</p>
          <p className="mt-1.5 text-2xs font-semibold text-txt-4">{stat.label}</p>
        </Surface>
      ))}
    </div>
  );
}
