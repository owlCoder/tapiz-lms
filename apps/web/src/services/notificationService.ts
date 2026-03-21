import apiClient from "./apiClient";

export interface AppNotification {
  id: number;
  type: "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";
  message: string;
  isRead: boolean;
  createdAt: string;
  subject?: { id: number; name: string; code: string };
}

export const notificationService = {
  getAll: () => apiClient.get<AppNotification[]>("/notifications"),
  getUnreadCount: () => apiClient.get<{ count: number }>("/notifications/unread-count"),
  markAllRead: () => apiClient.post("/notifications/read-all", {}),
  markOneRead: (id: number) => apiClient.patch(`/notifications/${id}/read`, {}),
};
