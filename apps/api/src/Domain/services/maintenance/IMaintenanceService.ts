export interface MaintenanceState {
  expiresAt: number;
  activatedBy: number;
}

export interface IMaintenanceService {
  getState(): Promise<MaintenanceState | null>;
  start(durationMinutes: number, activatedBy: number): Promise<MaintenanceState>;
  stop(): Promise<void>;
  isActive(): Promise<boolean>;
}
