import jwt from "jsonwebtoken";
import { Result, Ok, Err } from "../../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { LoginResult } from "../../../../Domain/dto/auth/LoginResult";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { ITokenService } from "../../../../Domain/services/auth/token/ITokenService";


const JWT_SECRET = process.env.JWT_SECRET ?? "secret";

export class TokenService implements ITokenService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
  ) {}

  generateToken(
    userId: number,
    email: string,
    role: "assistant" | "student",
    firstName: string,
    lastName: string,
    plan: import("../../../../Domain/types").PlanType = "pro",
    institutionalContext?: {
      universityId: number | null;
      universityShortName: string | null;
      facultyId: number | null;
      facultyShortName: string | null;
      departmentId: number | null;
      chairId: number | null;
    },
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
      facultyId: institutionalContext?.facultyId ?? null,
      facultyShortName: institutionalContext?.facultyShortName ?? null,
      departmentId: institutionalContext?.departmentId ?? null,
      chairId: institutionalContext?.chairId ?? null,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
  }

  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    // This method is already implemented in LoginService; here we keep it for completeness, but LoginService already uses its own method.
    // For consistency, we can keep this method unused, or implement similarly.
    if (role === "assistant") {
      const result = await this.assistantRepo.findById(userId);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = this.generateToken(assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const token = this.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }
}