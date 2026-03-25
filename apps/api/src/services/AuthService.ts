import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { IAuthService } from "../Domain/services/IAuthService";
import type { LoginResult } from "../Domain/dto/LoginResult";
import type { RegisterStudentDto } from "../Domain/dto/RegisterStudentDto";
import type { ChangePasswordDto } from "../Domain/dto/ChangePasswordDto";
import type { IStudentRepository } from "../Domain/repositories/IStudentRepository";
import type { IAssistantRepository } from "../Domain/repositories/IAssistantRepository";
import type { JwtPayload } from "../types";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { AppDataSource } from "../config/database";
import { Assistant } from "../entities/Assistant";
import { Result, Err, Ok } from "../core/Result";

const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS ?? "10");
const JWT_SECRET = process.env.JWT_SECRET ?? "secret";
const DEFAULT_STUDENT_PASSWORD = "***REMOVED***";

export class AuthService implements IAuthService {
  constructor(
    private readonly studentRepo: IStudentRepository,
    private readonly assistantRepo: IAssistantRepository,
  ) {}

  async registerStudent(dto: RegisterStudentDto): Promise<Result<void>> {
    const { smer, indexNumber, enrollmentYear, lastName, firstName, email, password } = dto;

    if (!email.endsWith("@uns.ac.rs")) {
      return Err("Email mora završavati sa @uns.ac.rs", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (indexNumber < 1 || indexNumber > 300) {
      return Err("Broj indeksa mora biti između 1 i 300", StatusByCode[ErrorCode.VALIDATION]);
    }
    const currentYear = new Date().getFullYear();
    if (enrollmentYear < 2012 || enrollmentYear > currentYear) {
      return Err(`Godina upisa mora biti između 2012 i ${currentYear}`, StatusByCode[ErrorCode.VALIDATION]);
    }
    if (password.length < 6) {
      return Err("Lozinka mora imati najmanje 6 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    }

    const emailResult = await this.studentRepo.findByEmail(email);
    if (!emailResult.ok) return emailResult;
    if (emailResult.value) return Err("Email je već registrovan", StatusByCode[ErrorCode.CONFLICT]);

    const indexResult = await this.studentRepo.findByIndexNumber(smer, indexNumber, enrollmentYear);
    if (!indexResult.ok) return indexResult;
    if (indexResult.value) return Err("Broj indeksa je već registrovan", StatusByCode[ErrorCode.CONFLICT]);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const saveResult = await this.studentRepo.save({
      smer: smer || "PR", indexNumber, enrollmentYear, lastName, firstName, email, passwordHash,
    });
    if (!saveResult.ok) return saveResult;
    return Ok(undefined);
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    // Paralelno učitaj i assistanta i studenta — uštedi jedan round-trip ka bazi
    const [assistantResult, studentResult] = await Promise.all([
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);

    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant && assistant.isActive) {
      const match = await bcrypt.compare(password, assistant.passwordHash);
      if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);

      // Check 2FA
      if (assistant.twoFactorEnabled) {
        await this.send2FACode(email);
        return Ok({ twoFactorRequired: true, email });
      }

      // Record last login
      await AppDataSource.getRepository(Assistant).update(assistant.id, { lastLoginAt: new Date() });
      const payload: JwtPayload = {
        sub: assistant.id, email: assistant.email, role: "assistant",
        firstName: assistant.firstName, lastName: assistant.lastName,
      };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    const student = studentResult.value;
    if (!student || !student.isActive) {
      return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }
    const match = await bcrypt.compare(password, student.passwordHash);
    if (!match) return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);

    // Check 2FA
    if (student.twoFactorEnabled) {
      await this.send2FACode(email);
      return Ok({ twoFactorRequired: true, email });
    }

    const payload: JwtPayload = {
      sub: student.id, email: student.email, role: "student",
      firstName: student.firstName, lastName: student.lastName,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }

  private async send2FACode(email: string): Promise<void> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min

    // Obriši stare (istekle ili upotrebljene) kodove za ovaj email pre slanja novog
    await AppDataSource.query(
      `DELETE FROM twofa_codes WHERE email = $1 AND ("expiresAt" < NOW() OR used = TRUE)`,
      [email],
    );

    // Store code in DB
    await AppDataSource.query(
      `INSERT INTO twofa_codes (email, code, "expiresAt") VALUES ($1, $2, $3)`,
      [email, code, expiresAt],
    );

    // Try to send via mail service (fire and forget — if it fails, login still has the code in DB)
    const mailServiceUrl = process.env.MAIL_SERVICE_URL ?? "https://evident-mail-service.vercel.app";
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 15000);
      await fetch(`${mailServiceUrl}/api/send-2fa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: email, code }),
        signal: ctrl.signal,
      });
      clearTimeout(timeout);
    } catch {
      // Mail service unavailable — proceed silently (2FA will be skipped on verify if service is down)
    }
  }

  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    // Find latest valid code for this email
    const rows: any[] = await AppDataSource.query(
      `SELECT id FROM twofa_codes
       WHERE email = $1 AND code = $2 AND used = FALSE AND "expiresAt" > NOW()
       ORDER BY "createdAt" DESC LIMIT 1`,
      [email, code],
    );

    if (rows.length === 0) {
      return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    // Mark code as used
    await AppDataSource.query(`UPDATE twofa_codes SET used = TRUE WHERE id = $1`, [rows[0].id]);

    // Now issue token
    const [assistantResult, studentResult] = await Promise.all([
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);

    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const assistant = assistantResult.value;
    if (assistant && assistant.isActive) {
      await AppDataSource.getRepository(Assistant).update(assistant.id, { lastLoginAt: new Date() });
      const payload: JwtPayload = {
        sub: assistant.id, email: assistant.email, role: "assistant",
        firstName: assistant.firstName, lastName: assistant.lastName,
      };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    const student = studentResult.value;
    if (!student || !student.isActive) {
      return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }
    const payload: JwtPayload = {
      sub: student.id, email: student.email, role: "student",
      firstName: student.firstName, lastName: student.lastName,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }

  async toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>> {
    if (role === "assistant") {
      await AppDataSource.getRepository(Assistant).update(userId, { twoFactorEnabled: enabled });
    } else {
      await AppDataSource.query(`UPDATE students SET "twoFactorEnabled" = $1 WHERE id = $2`, [enabled, userId]);
    }
    return Ok(undefined);
  }

  async get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>> {
    if (role === "assistant") {
      const a = await AppDataSource.getRepository(Assistant).findOneBy({ id: userId });
      return Ok(a?.twoFactorEnabled ?? false);
    } else {
      const rows: any[] = await AppDataSource.query(`SELECT "twoFactorEnabled" FROM students WHERE id = $1`, [userId]);
      return Ok(rows[0]?.twoFactorEnabled ?? false);
    }
  }


  async seedAssistant(
    email: string, password: string, firstName: string, lastName: string, secretKey: string,
  ): Promise<Result<void>> {
    if (!process.env.SEED_SECRET_KEY || secretKey !== process.env.SEED_SECRET_KEY) {
      return Err("Nedozvoljeno", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    const existResult = await this.assistantRepo.findByEmail(email);
    if (!existResult.ok) return existResult;
    if (existResult.value) return Err("Asistent sa tim emailom već postoji", StatusByCode[ErrorCode.CONFLICT]);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const saveResult = await this.assistantRepo.save({
      email, passwordHash, firstName: firstName ?? "Asistent", lastName: lastName ?? "",
    });
    if (!saveResult.ok) return saveResult;
    return Ok(undefined);
  }

  async resetStudentPassword(studentId: number): Promise<Result<string>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;

    const student = studentResult.value;
    student.passwordHash = await bcrypt.hash(DEFAULT_STUDENT_PASSWORD, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(`Lozinka je resetovana na: ${DEFAULT_STUDENT_PASSWORD}`);
  }

  async changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>> {
    if (dto.newPassword.length < 6) {
      return Err("Nova lozinka mora imati najmanje 6 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    }
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;

    const student = studentResult.value;
    const match = await bcrypt.compare(dto.currentPassword, student.passwordHash);
    if (!match) return Err("Trenutna lozinka nije ispravna", StatusByCode[ErrorCode.VALIDATION]);

    student.passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>> {
    if (dto.newPassword.length < 6) {
      return Err("Nova lozinka mora imati najmanje 6 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    }
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;

    const assistant = assistantResult.value;
    const match = await bcrypt.compare(dto.currentPassword, assistant.passwordHash);
    if (!match) return Err("Trenutna lozinka nije ispravna", StatusByCode[ErrorCode.VALIDATION]);

    assistant.passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getAssistantProfile(assistantId: number): Promise<Result<{ email: string; firstName: string; lastName: string; lastLoginAt: Date | null; createdAt: Date }>> {
    const repo = AppDataSource.getRepository(Assistant);
    const assistant = await repo.findOneBy({ id: assistantId });
    if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok({
      email: assistant.email,
      firstName: assistant.firstName,
      lastName: assistant.lastName,
      lastLoginAt: assistant.lastLoginAt,
      createdAt: assistant.createdAt,
    });
  }

  async deactivateAssistant(assistantId: number, password: string): Promise<Result<void>> {
    const repo = AppDataSource.getRepository(Assistant);
    const assistant = await repo.findOneBy({ id: assistantId });
    if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const match = await bcrypt.compare(password, assistant.passwordHash);
    if (!match) return Err("Pogrešna lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    await repo.update(assistantId, { isActive: false });
    return Ok(undefined);
  }

  async getStudentProfile(studentId: number): Promise<Result<{ email: string; firstName: string; lastName: string; createdAt: Date }>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const s = studentResult.value;
    return Ok({
      email: s.email,
      firstName: s.firstName,
      lastName: s.lastName,
      createdAt: s.createdAt,
    });
  }

  async deactivateStudent(studentId: number, password: string): Promise<Result<void>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const student = studentResult.value;
    const match = await bcrypt.compare(password, student.passwordHash);
    if (!match) return Err("Pogrešna lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    student.isActive = false;
    await this.studentRepo.update(student);
    return Ok(undefined);
  }
}