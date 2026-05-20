export const JWT_SECRET    = process.env.JWT_SECRET ?? "secret";
export const SALT_ROUNDS   = Math.max(10, parseInt(process.env.SALT_ROUNDS ?? "12", 10));
export const CLIENT_URL    = process.env.CLIENT_URL ?? "";
export const QR_EXPIRY_SEC = parseInt(process.env.QR_EXPIRY_SECONDS ?? "300", 10);
