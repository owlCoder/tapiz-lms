// API calls for notification listing and unread count.
import { AppNotification } from "../models/notifications/AppNotification";
import apiClient from "./apiClient";

export const notificationService = {
  getAll: () => apiClient.get<AppNotification[]>("/notifications"),
  getUnreadCount: () => apiClient.get<{ count: number }>("/notifications/unread-count"),
  markAllRead: () => apiClient.post("/notifications/read-all", {}),
  markOneRead: (id: number) => apiClient.patch(`/notifications/${id}/read`, {}),
};
