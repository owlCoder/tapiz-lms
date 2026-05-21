// Server-side maintenance mode — state is stored in Valkey (via REST API),
// polled every 10 s so all clients reflect the real server state.
import { useState, useEffect, useCallback, ReactNode } from "react";
import { Ctx } from "../features/dashboard/hooks/useMaintenance";
import { env } from "../lib/env";

const API_BASE = env.VITE_API_URL;
const POLL_INTERVAL_MS = 10_000;

interface StatusResponse {
  isActive: boolean;
  expiresAt: number | null;
  activatedBy: number | null;
}

async function fetchStatus(): Promise<StatusResponse> {
  const res = await fetch(`${API_BASE}/maintenance/status`);
  if (!res.ok) throw new Error("maintenance status fetch failed");
  return res.json() as Promise<StatusResponse>;
}

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StatusResponse>({
    isActive: false,
    expiresAt: null,
    activatedBy: null,
  });

  const poll = useCallback(async () => {
    try {
      const data = await fetchStatus();
      setState(data);
    } catch {
      // Network/server error — leave last known state, don't crash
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
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_BASE}/maintenance/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ durationMinutes }),
      });
      if (res.ok) {
        const data: StatusResponse = await res.json();
        setState(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const stop = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_BASE}/maintenance/stop`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        setState({ isActive: false, expiresAt: null, activatedBy: null });
      }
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