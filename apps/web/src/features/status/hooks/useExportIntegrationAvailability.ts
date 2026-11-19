import type { SystemHealthStatusData } from "../models/SystemStatus";
import { useSystemStatusQuery } from "./useSystemStatusQuery";
import { useSystemSnapshotStale } from "./useSystemSnapshotStale";

export interface ExportIntegrationAvailability {
  excelAvailable: boolean;
  pdfAvailable: boolean;
}

export function resolveExportIntegrationAvailability(
  snapshot: SystemHealthStatusData | undefined,
  isError: boolean,
  isStale: boolean,
): ExportIntegrationAvailability {
  // A missing, stale, or failed status check is only an unknown signal. It must
  // not prevent a direct export request, which retains its own error handling.
  if (isError || !snapshot || isStale) {
    return { excelAvailable: true, pdfAvailable: true };
  }

  return {
    excelAvailable: snapshot.components.excel.status !== "unavailable",
    pdfAvailable: snapshot.components.pdf.status !== "unavailable",
  };
}

export function useExportIntegrationAvailability() {
  const { data, isError, refetch } = useSystemStatusQuery({ enabled: false, poll: false });
  const isStale = useSystemSnapshotStale(data);
  return {
    ...resolveExportIntegrationAvailability(data, isError, isStale),
    checkAvailability: () => { void refetch(); },
  };
}
