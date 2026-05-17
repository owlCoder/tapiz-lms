import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";

export function AssistantSkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[48, 40, 20, 16, 32].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}
