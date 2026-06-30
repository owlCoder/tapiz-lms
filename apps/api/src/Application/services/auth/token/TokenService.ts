import jwt from "jsonwebtoken";
import { ITokenService } from "../../../../Domain/services/auth/token/ITokenService";
import { JWT_SECRET, JWT_EXPIRY } from "../../../../shared/config";

export class TokenService implements ITokenService {
  generateToken(
    userId: number,
    email: string,
    role: "assistant" | "student" | "super_admin" | "faculty_manager",
    firstName: string,
    lastName: string,
    plan: import("../../../../Domain/types").PlanType = "starter",
    institutionalContext?: import("../../../../Domain/services/auth/token/ITokenService").InstitutionalContext,
  ): string {
    const payload = {
      sub: userId,
      email,
      role,
      firstName,
      lastName,
      plan,
      universityId: institutionalContext?.universityId ?? null,
      universityShortName: institutionalContext?.universityShortName ?? null,
      universityName: institutionalContext?.universityName ?? null,
      facultyId: institutionalContext?.facultyId ?? null,
      facultyShortName: institutionalContext?.facultyShortName ?? null,
      facultyName: institutionalContext?.facultyName ?? null,
      departmentId: institutionalContext?.departmentId ?? null,
      chairId: institutionalContext?.chairId ?? null,
      planExpiresAt: institutionalContext?.planExpiresAt ?? null,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY as jwt.SignOptions["expiresIn"] });
  }

  generateTempToken(userId: number, role: "super_admin" | "faculty_manager"): string {
    return jwt.sign({ sub: userId, role, temp: true }, JWT_SECRET, { expiresIn: "10m" });
  }
}
