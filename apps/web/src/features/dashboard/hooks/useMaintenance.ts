import { createContext, useContext } from "react";

export interface MaintenanceCtx {
  isActive: boolean;
  expiresAt: number | null;   // epoch ms
  activatedBy: number | null; // user sub who activated
  start: (durationMinutes: number, byUserId: number) => void;
  stop: () => void;
}

export const Ctx = createContext<MaintenanceCtx | null>(null);

export function useMaintenance() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMaintenance must be inside MaintenanceProvider");
  return ctx;
}