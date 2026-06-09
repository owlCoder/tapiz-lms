// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { AppInfoCard, SectionHeader, Sparkline, SubjectRow, AdminDrawer, MaintenanceCard, AtRiskCard, AttendanceChart, DashboardHero, StatusBar, DashboardKpiCard, UptimeGraph } from "./components";
export type { HealthData, HealthReadyData } from "./models";
export { useHealthQuery, useHealthReadyQuery, Ctx, useMaintenance, NOTIF_PAGE, NOTIF_LIMIT, useNotifications, useUnreadCount } from "./hooks";
export type { MaintenanceCtx } from "./hooks";
export { statusService } from "@tapizlabs/sdk/resources/dashboard/statusService";
export type { ServiceRow, StatusData } from "@tapizlabs/sdk/resources/dashboard/statusService";