import { Skeleton } from "@tapizlabs/ui";

const COLUMN_WIDTH_CLASSES = ["w-40", "w-44", "w-28", "w-16", "w-20"];

export function FMStudentSkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i} className="border-t border-border/60">
          {COLUMN_WIDTH_CLASSES.map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 ${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

