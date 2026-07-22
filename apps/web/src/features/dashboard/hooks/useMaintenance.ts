import { createContext, useContext } from "react";

export interface MaintenanceCtx {
  isActive: boolean;
  expiresAt: number | null;   // epoch ms
  activatedBy: number | null; // user sub who activated
  scheduledStartAt: number | null;
  scheduledDurationMinutes: number | null;
  scheduledMessage: string | null;
  start: (durationMinutes: number, byUserId: number) => void;
  stop: () => void;
  schedule: (scheduledStartAt: number, durationMinutes: number, message: string | null) => void;
  cancelSchedule: () => void;
}

export const Ctx = createContext<MaintenanceCtx | null>(null);

export function useMaintenance() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMaintenance must be inside MaintenanceProvider");
  return ctx;
}