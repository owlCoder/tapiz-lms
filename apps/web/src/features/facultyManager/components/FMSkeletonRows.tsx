import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";

export function FMAssistantSkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[40, 44, 16, 28].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function FMStudentSkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[40, 44, 28, 16, 20].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}
