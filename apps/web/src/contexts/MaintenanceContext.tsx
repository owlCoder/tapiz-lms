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
  scheduledStartAt: number | null;
  scheduledDurationMinutes: number | null;
  scheduledMessage: string | null;
}

const emptyState: StatusResponse = {
  isActive: false,
  expiresAt: null,
  activatedBy: null,
  scheduledStartAt: null,
  scheduledDurationMinutes: null,
  scheduledMessage: null,
};

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StatusResponse>(emptyState);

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
      setState(emptyState);
    } catch {
      // ignore
    }
  }, []);

  const schedule = useCallback(async (scheduledStartAt: number, durationMinutes: number, message: string | null) => {
    try {
      const res = await systemService.scheduleMaintenance(scheduledStartAt, durationMinutes, message);
      setState((prev) => ({
        ...prev,
        scheduledStartAt: res.data.scheduledStartAt,
        scheduledDurationMinutes: res.data.scheduledDurationMinutes,
        scheduledMessage: res.data.scheduledMessage,
      }));
    } catch {
      // ignore
    }
  }, []);

  const cancelSchedule = useCallback(async () => {
    try {
      await systemService.cancelScheduledMaintenance();
      setState((prev) => ({ ...prev, scheduledStartAt: null, scheduledDurationMinutes: null, scheduledMessage: null }));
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
        scheduledStartAt: state.scheduledStartAt,
        scheduledDurationMinutes: state.scheduledDurationMinutes,
        scheduledMessage: state.scheduledMessage,
        start,
        stop,
        schedule,
        cancelSchedule,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
