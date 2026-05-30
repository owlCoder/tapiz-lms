import { jwtDecode } from "jwt-decode";
import { jwtClaimsSchema } from "./schema";
import type { DeviceType, SessionInfo, TranslationFn } from "./types";

function getDeviceFromUserAgent(userAgent: string): { deviceType: DeviceType; device: string } {
  if (/iPad|Tablet/i.test(userAgent)) return { deviceType: "tablet", device: "__tablet__" };
  if (/Mobile|Android|iPhone/i.test(userAgent)) return { deviceType: "mobile", device: "__mobile__" };
  if (/Chrome/i.test(userAgent) && !/Edge/i.test(userAgent)) return { deviceType: "desktop", device: "Chrome" };
  if (/Firefox/i.test(userAgent)) return { deviceType: "desktop", device: "Firefox" };
  if (/Safari/i.test(userAgent)) return { deviceType: "desktop", device: "Safari" };
  if (/Edge/i.test(userAgent)) return { deviceType: "desktop", device: "Edge" };
  return { deviceType: "desktop", device: "Web pregledač" };
}

export function parseCurrentSession(token: string): SessionInfo | null {
  try {
    const claims = jwtClaimsSchema.parse(jwtDecode(token));
    const deviceInfo = getDeviceFromUserAgent(navigator.userAgent);
    return {
      id: `current-${claims.iat}`,
      ...deviceInfo,
      issuedAt: new Date(claims.iat * 1000),
      expiresAt: new Date(claims.exp * 1000),
    };
  } catch {
    return null;
  }
}

export function formatRelativeTime(date: Date, t: TranslationFn): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return t("shared.timeJustNow");
  if (minutes < 60) return t("shared.timeMinAgo", { count: minutes });
  if (hours < 24) return t("shared.timeHoursAgo", { count: hours });
  return t("shared.timeDaysAgo", { count: days });
}

export function formatExpiresIn(date: Date, t: TranslationFn): string {
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return t("shared.timeExpired");
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (hours < 1) return t("shared.timeExpiringSoon");
  if (hours < 24) return t("shared.timeExpiresInHours", { count: hours });
  return t("shared.timeExpiresInDays", { count: days });
}

export function resolveDeviceLabel(device: string, t: TranslationFn) {
  if (device === "__tablet__") return t("shared.deviceTablet");
  if (device === "__mobile__") return t("shared.deviceMobile");
  return device;
}
