import bcrypt from "bcryptjs";
import { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../core/Result";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { ILoginService } from "../../../Domain/services/auth/ILoginService";
import { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { ITokenService } from "../../../Domain/services/auth/token/ITokenService";

export class LoginService implements ILoginService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
  ) {}

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    const studentResult = await this.studentRepo.findByEmail(email);
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant && assistant.isActive) {
      const match = await bcrypt.compare(password, assistant.passwordHash);
      if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
      if (assistant.twoFactorEnabled) {
        await this.twoFactorService.sendCode(email);
        return Ok({ twoFactorRequired: true, email });
      }
      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = this.tokenService.generateToken(assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    const student = studentResult.value;
    if (!student || !student.isActive) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const match = await bcrypt.compare(password, student.passwordHash);
    if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    if (student.twoFactorEnabled) {
      await this.twoFactorService.sendCode(email);
      return Ok({ twoFactorRequired: true, email });
    }
    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }

  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    const verifyResult = await this.twoFactorService.verifyCode(email, code);
    if (!verifyResult.ok) return verifyResult;
    // verifyResult.value is null; now fetch user and generate token
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    const studentResult = await this.studentRepo.findByEmail(email);
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant && assistant.isActive) {
      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = this.tokenService.generateToken(assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }
    const student = studentResult.value;
    if (!student || !student.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }

  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    if (role === "assistant") {
      const result = await this.assistantRepo.findById(userId);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = this.tokenService.generateToken(assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const token = this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }
}