/*
 * Kept as a named module so existing call sites do not change, but the
 * content shape is gone: every in-flight region now renders the one shared
 * loading state instead of a bespoke grey mirror of the layout.
 */
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

export function FMAssistantSkeletonRows({ cols = 5 }: { cols?: number } = {}) {
  return (
    <tr>
      <td colSpan={cols}>
        <PageLoadingState size="compact" />
      </td>
    </tr>
  );
}
