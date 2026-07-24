export type ResourceBookingNoticeKind = "rejected" | "cancelled" | "approved";

export interface SendResourceBookingNoticeBody {
  to: string;
  kind: ResourceBookingNoticeKind;
  resourceName: string;
  startTime: string;
  endTime: string;
  appName?: string;
}
