import { useEffect, useState } from "react";
import { statusService, type StatusData } from "@tapizlabs/sdk/resources/dashboard/statusService";

export function useAppStatus() {
  const [status, setStatus] = useState<StatusData | null>(null);

  useEffect(() => {
    statusService.getStatus().then(setStatus).catch(() => undefined);
  }, []);

  return status;
}
