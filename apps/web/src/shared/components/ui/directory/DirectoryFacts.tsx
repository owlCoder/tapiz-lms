export interface DirectoryFact {
  label: string;
  value: string;
}

/** What is known about an account, one row per fact. */
export function DirectoryFacts({ facts }: { facts: DirectoryFact[] }) {
  return (
    <dl className="border-b border-(--tapiz-card-border) px-4 py-1">
      {facts.map((fact) => (
        <div key={fact.label} className="flex justify-between gap-3 border-t border-(--tapiz-card-border) py-2.5 first:border-t-0">
          <dt className="text-sm text-txt-3">{fact.label}</dt>
          <dd className="min-w-0 text-right text-sm font-semibold wrap-break-word text-txt-1">{fact.value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}
