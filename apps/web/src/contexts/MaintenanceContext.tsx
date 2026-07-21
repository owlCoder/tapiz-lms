// Server-side maintenance mode - state is stored in Valkey (via REST API),
// polled every 10 s so all clients reflect the real server state.
import { useState, useEffect, useCallback, ReactNode } from "react";
import { Ctx } from "../features/dashboard/hooks/useMaintenance";
import { systemService } from "@tapizlabs/sdk/system";

const POLL_INTERVAL_MS = 10_000;

interface StatusResponse {
  isActive: boolean;
  expiresAt: number | null;
  activatedBy: number | null;
}

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StatusResponse>({
    isActive: false,
    expiresAt: null,
    activatedBy: null,
  });

  const poll = useCallback(async () => {
    try {
      const res = await systemService.getMaintenanceStatus();
      setState(res.data);
    } catch {
      // Network/server error - leave last known state, don't crash
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => poll(), 0);
    return () => clearTimeout(timer);
  }, [poll]);

  useEffect(() => {
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  const start = useCallback(async (durationMinutes: number) => {
    try {
      const res = await systemService.startMaintenance(durationMinutes);
      setState(res.data);
    } catch {
      // ignore
    }
  }, []);

  const stop = useCallback(async () => {
    try {
      await systemService.stopMaintenance();
      setState({ isActive: false, expiresAt: null, activatedBy: null });
    } catch {
      // ignore
    }
  }, []);

  return (
    <Ctx.Provider
      value={{
        isActive: state.isActive,
        expiresAt: state.expiresAt,
        activatedBy: state.activatedBy,
        start,
        stop,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
