import { useEffect, useState, useCallback } from "react";
import { notificationService } from "../services/notificationService";
import { useAuth } from "./useAuth";
import { AppNotification } from "../models/notifications/AppNotification";

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const isStudent = user?.role === "student";

  const load = useCallback(async () => {
    if (!isStudent) return;
    try {
      setLoading(true);
      const res = await notificationService.getAll();
      setNotifications(res.data);
    } catch {
      //
    } finally {
      setLoading(false);
    }
  }, [isStudent]);

  useEffect(() => {
    load();
    if (!isStudent) return;
    // Poll every 60s
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, [load, isStudent]);

  const markAllRead = useCallback(async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch { /* noop */ }
  }, []);

  const markOneRead = useCallback(async (id: number) => {
    try {
      await notificationService.markOneRead(id);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
    } catch { /* noop */ }
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return { notifications, unreadCount, loading, markAllRead, markOneRead, reload: load };
}
