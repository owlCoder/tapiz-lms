export function ProfileFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-txt-3">{label.replace(/:$/, "")}</dt>
      <dd className="text-sm font-semibold text-txt-1">{value}</dd>
    </div>
  );
}
