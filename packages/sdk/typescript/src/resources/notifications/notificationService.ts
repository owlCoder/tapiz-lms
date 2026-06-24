// API calls for notification listing and unread count.
import { AppNotification } from "../../models/notifications/AppNotification";
import apiClient from "../../client/apiClient";
import type { PageResult } from "../../types/pagination";

export const notificationService = {
  getAll: (page = 1, limit = 50) =>
    apiClient.get<PageResult<AppNotification>>(`/notifications?page=${page}&limit=${limit}`),
  getUnreadCount: () => apiClient.get<{ count: number }>("/notifications/unread-count"),
  markAllRead: () => apiClient.post("/notifications/read-all", {}),
  markOneRead: (id: number) => apiClient.patch(`/notifications/${id}/read`, {}),
  send: (subjectId: number, message: string, targetStudentId?: number) =>
    apiClient.post<{ sent: number }>("/notifications/send", { subjectId, message, targetStudentId }),
};
