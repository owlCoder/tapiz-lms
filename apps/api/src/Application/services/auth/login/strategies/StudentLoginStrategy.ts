import type { LoginResult } from "../../../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../../../shared/result";
import type { IStudentBaseRepository } from "../../../../../Domain/repositories/student/IStudentBaseRepository";
import type { ITwoFactorService } from "../../../../../Domain/services/auth/twofa/ITwoFactorService";
import type { Student } from "../../../../../Domain/models/Student";
import type { ComparePasswordFn, LoginAttemptInput, LoginRoleStrategy } from "./types";
import type { TwoFaIdentity } from "../../../../../Domain/types";

type BuildStudentTokenFn = (student: Student) => Promise<{ token: string; facultyLogoUrl: string | null }>;

export class StudentLoginStrategy implements LoginRoleStrategy {
  readonly role = "student" as const;

  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly comparePasswordOrDummy: ComparePasswordFn,
    private readonly buildStudentToken: BuildStudentTokenFn,
  ) {}

  async tryLogin(input: LoginAttemptInput): Promise<Result<LoginResult> | null> {
    const candidate = input.candidates.student;
    const match = await this.comparePasswordOrDummy(input.password, candidate?.passwordHash);
    if (!candidate || !match) return null;

    if (!candidate.isActive) {
      return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    if (!candidate.isApproved) {
      return Err("Nalog čeka odobrenje od strane administracije fakulteta.", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    if (candidate.twoFactorEnabled) {
      const method = (candidate.twoFactorMethod as "email" | "totp") ?? "email";
      if (method === "email") {
        await this.twoFactorService.sendCode(input.email, { id: candidate.id, role: "student" });
      } else {
        await this.twoFactorService.storeIdentity(input.email, { id: candidate.id, role: "student" });
      }
      return Ok({ twoFactorRequired: true, twoFactorMethod: method, email: input.email });
    }

    const fullResult = await this.studentRepo.findByIdFull(candidate.id);
    if (!fullResult.ok) return fullResult;
    const student = fullResult.value;
    const { token, facultyLogoUrl } = await this.buildStudentToken(student);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt, facultyLogoUrl });
  }

  async verifyIdentity(identity: TwoFaIdentity): Promise<Result<LoginResult> | null> {
    if (identity.role !== this.role) return null;

    const result = await this.studentRepo.findByIdFull(identity.id);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije pronadjen", StatusByCode[ErrorCode.UNAUTHORIZED]);
    if (!student.isApproved) return Err("Nalog čeka odobrenje od strane administracije fakulteta.", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const { token, facultyLogoUrl } = await this.buildStudentToken(student);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt, facultyLogoUrl });
  }

  async refreshToken(userId: number): Promise<Result<LoginResult>> {
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
    if (!student.isApproved) return Err("Nalog čeka odobrenje od strane administracije fakulteta.", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const { token, facultyLogoUrl } = await this.buildStudentToken(student);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, facultyLogoUrl });
  }
}
