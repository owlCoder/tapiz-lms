export interface MaintenanceState {
  expiresAt: number;
  activatedBy: number;
}

/** An announced-ahead-of-time maintenance window. Not auto-triggered — a super_admin still has to
 *  call `start()` manually when the window arrives; this is only a heads-up banner shown to users. */
export interface ScheduledMaintenanceState {
  scheduledStartAt: number;
  scheduledDurationMinutes: number;
  message: string | null;
  scheduledBy: number;
}

export interface IMaintenanceService {
  getState(): Promise<MaintenanceState | null>;
  start(durationMinutes: number, activatedBy: number): Promise<MaintenanceState>;
  stop(): Promise<void>;
  isActive(): Promise<boolean>;
  getScheduled(): Promise<ScheduledMaintenanceState | null>;
  schedule(scheduledStartAt: number, durationMinutes: number, message: string | null, scheduledBy: number): Promise<ScheduledMaintenanceState>;
  cancelScheduled(): Promise<void>;
}
