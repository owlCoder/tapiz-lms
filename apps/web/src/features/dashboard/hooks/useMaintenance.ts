import { createContext, useContext } from "react";

export interface MaintenanceCtx {
  isActive: boolean;
  expiresAt: number | null;   // epoch ms
  activatedBy: number | null; // user sub who activated
  scheduledStartAt: number | null;
  scheduledDurationMinutes: number | null;
  scheduledMessage: string | null;
  start: (durationMinutes: number) => Promise<void>;
  stop: () => Promise<void>;
  schedule: (scheduledStartAt: number, durationMinutes: number, message: string | null) => Promise<void>;
  cancelSchedule: () => Promise<void>;
}

export const Ctx = createContext<MaintenanceCtx | null>(null);

export function useMaintenance() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMaintenance must be inside MaintenanceProvider");
  return ctx;
}
