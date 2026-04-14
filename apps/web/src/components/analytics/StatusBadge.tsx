import { Row } from "../../types/StatsRow";


export function StatusBadge({ status }: { status: Row["status"] }) {
  const styles = {
    Ispunio: "bg-emerald-50 text-emerald-700",
    Rizik: "bg-amber-50 text-amber-700",
    Nedovoljno: "bg-red-50 text-red-600",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 -ml-1 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  );
}