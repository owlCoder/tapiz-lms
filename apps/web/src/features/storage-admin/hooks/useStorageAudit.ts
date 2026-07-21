import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { storageService } from "@tapizlabs/sdk/storage";
import type { StorageAuditLogEntry, StorageAuditQueryParams } from "@tapizlabs/sdk/contracts";

export interface StorageAuditFilters {
  scope?: string;
  actor?: string;
  action?: string;
  from?: string;
  to?: string;
}

const PAGE_SIZE = 50;

/**
 * Cursor-paginated audit log (per `planstorage.md` section 8: `GET /api/admin/audit` returns
 * `nextCursor`, not a total page count) - accumulates pages client-side as "load more" rather
 * than faking page numbers against the shared `Pagination` component (which is page-count based).
 */
export function useStorageAudit(filters: StorageAuditFilters) {
  const [cursorStack, setCursorStack] = useState<(string | undefined)[]>([undefined]);
  const cursor = cursorStack[cursorStack.length - 1];

  const params: StorageAuditQueryParams = { ...filters, cursor, limit: PAGE_SIZE };

  const query = useQuery({
    queryKey: ["storage-admin", "audit", filters, cursor],
    queryFn: () => storageService.getAudit(params),
    placeholderData: (prev) => prev,
  });

  const entries: StorageAuditLogEntry[] = query.data?.data ?? [];
  const hasNext = Boolean(query.data?.nextCursor);
  const hasPrev = cursorStack.length > 1;

  const goNext = () => {
    if (query.data?.nextCursor) {
      setCursorStack((s) => [...s, query.data!.nextCursor!]);
    }
  };
  const goPrev = () => {
    setCursorStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  };
  const resetPaging = () => setCursorStack([undefined]);

  return { ...query, entries, hasNext, hasPrev, goNext, goPrev, resetPaging };
}
