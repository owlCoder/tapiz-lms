export type DeviceType = "desktop" | "mobile" | "tablet";

export type SessionInfo = {
  id: string;
  device: string;
  deviceType: DeviceType;
  issuedAt: Date;
  expiresAt: Date;
};

export type TranslationFn = (key: string, opts?: Record<string, unknown>) => string;
