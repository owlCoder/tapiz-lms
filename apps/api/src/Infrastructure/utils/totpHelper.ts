import * as OTPAuth from "otpauth";

export function buildTotp(secret: string): OTPAuth.TOTP {
  return new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });
}

export function generateTotpSetup(email: string, appName: string): { otpauthUrl: string; base32: string } {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({ issuer: appName, label: email, algorithm: "SHA1", digits: 6, period: 30, secret });
  return { otpauthUrl: totp.toString(), base32: secret.base32 };
}
