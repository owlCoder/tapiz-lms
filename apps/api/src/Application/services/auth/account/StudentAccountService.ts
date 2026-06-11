import bcrypt from "bcryptjs";
import { Result, Err, Ok } from "../../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { RegisterStudentDto } from "../../../../Domain/dto/auth/RegisterStudentDto";
import { UpdateStudentProfileDto } from "../../../../Domain/dto/auth/UpdateStudentProfileDto";
import { StudentProfileDto } from "../../../../Domain/dto/common/StudentProfileDto";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { IStudentAccountService } from "../../../../Domain/services/auth/account/IStudentAccountService";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import type { IStudyProgramRepository } from "../../../../Domain/repositories/institution/IStudyProgramRepository";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { runInBackground } from "../../../../Infrastructure/background/backgroundTask";
import { randomBytes } from "crypto";
import { SALT_ROUNDS, CLIENT_URL, ALLOWED_STUDENT_EMAIL_SUFFIXES } from "../../../../shared/config";

function generateTemporaryPassword(): string {
  return randomBytes(12).toString("base64url");
}

export class StudentAccountService implements IStudentAccountService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly emailService: IEmailService,
    private readonly studyProgramRepo?: IStudyProgramRepository,
  ) {}

  async register(dto: RegisterStudentDto): Promise<Result<void>> {
    const { studyProgramId, smer: smerDirect, indexNumber, enrollmentYear, lastName, firstName, email, password, grupa, universityId, facultyId, allowDuplicateIndex } = dto;
    const emailLower = email.trim().toLowerCase();
    const isAcademicEmail = ALLOWED_STUDENT_EMAIL_SUFFIXES.some((suffix) => emailLower.endsWith(`.${suffix}`) || emailLower.endsWith(`@${suffix}`));
    if (!isAcademicEmail) {
      return Err(`Email mora završavati na: ${ALLOWED_STUDENT_EMAIL_SUFFIXES.join(", ")}`, StatusByCode[ErrorCode.VALIDATION]);
    }
    if (indexNumber < 1 || indexNumber > 300)
      return Err("Broj indeksa mora biti između 1 i 300", StatusByCode[ErrorCode.VALIDATION]);
    const currentYear = new Date().getFullYear();
    if (enrollmentYear < 2012 || enrollmentYear > currentYear)
      return Err(`Godina upisa mora biti između 2012 i ${currentYear}`, StatusByCode[ErrorCode.VALIDATION]);
    if (password.length < 8)
      return Err("Lozinka mora imati najmanje 8 karaktera", StatusByCode[ErrorCode.VALIDATION]);

    // Resolve study program → smer shortName (new flow), or use direct smer string (admin flow)
    let smer = smerDirect ?? "PR";
    if (studyProgramId !== undefined && this.studyProgramRepo) {
      const spResult = await this.studyProgramRepo.findById(studyProgramId);
      if (!spResult.ok) return spResult;
      if (!spResult.value || !spResult.value.isActive) {
        return Err("Izabrani smer nije pronađen ili nije aktivan", StatusByCode[ErrorCode.VALIDATION]);
      }
      smer = spResult.value.shortName;
    }

    const [emailResult, indexResult] = await Promise.all([
      this.studentRepo.findByEmail(email),
      this.studentRepo.findByIndexNumber(smer, indexNumber, enrollmentYear),
    ]);
    if (!emailResult.ok) return emailResult;
    if (emailResult.value) return Err("Email je već registrovan", StatusByCode[ErrorCode.CONFLICT]);
    if (!indexResult.ok) return indexResult;
    // A matching index is normally a conflict. allowDuplicateIndex is an explicit
    // admin override for the rare but valid case of two students sharing the same
    // (smer, indexNumber, enrollmentYear) — it bypasses both this check and the
    // partial unique index (which excludes allowDuplicateIndex = TRUE rows).
    if (indexResult.value && !allowDuplicateIndex)
      return Err("Broj indeksa je već registrovan", StatusByCode[ErrorCode.CONFLICT]);

    if (grupa !== undefined && grupa !== null && (grupa < 1 || grupa > 100))
      return Err("Broj grupe mora biti između 1 i 100", StatusByCode[ErrorCode.VALIDATION]);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const saveResult = await this.studentRepo.save({
      smer, indexNumber, enrollmentYear, lastName, firstName, email, passwordHash,
      grupa: grupa ?? null,
      universityId: universityId ?? null,
      facultyId: facultyId ?? null,
      allowDuplicateIndex: allowDuplicateIndex ?? false,
    });
    if (!saveResult.ok) return saveResult;
    return Ok(undefined);
  }

  async resetPasswordByFaculty(studentId: number, actorFacultyId: number): Promise<Result<{ temporaryPassword: string }>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (student.facultyId !== actorFacultyId) return Err("Nemate dozvolu da resetujete lozinku ovom studentu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.resetPassword(studentId);
  }

  async resetPassword(studentId: number): Promise<Result<{ temporaryPassword: string }>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    const temporaryPassword = generateTemporaryPassword();
    student.passwordHash = await bcrypt.hash(temporaryPassword, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok({ temporaryPassword });
  }

  async changePassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>> {
    if (dto.newPassword.length < 8)
      return Err("Nova lozinka mora imati najmanje 8 karaktera", StatusByCode[ErrorCode.VALIDATION]);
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

  async getProfile(studentId: number): Promise<Result<StudentProfileDto>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const s = result.value;
    return Ok({ email: s.email, firstName: s.firstName, lastName: s.lastName, grupa: s.grupa, createdAt: s.createdAt });
  }

  async updateProfile(studentId: number, dto: UpdateStudentProfileDto): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return result;
    const student = result.value;
    if (dto.firstName?.trim()) student.firstName = dto.firstName.trim();
    if (dto.lastName?.trim()) student.lastName = dto.lastName.trim();
    if (dto.grupa !== undefined) {
      if (dto.grupa !== null && (dto.grupa < 1 || dto.grupa > 100))
        return Err("Broj grupe mora biti između 1 i 100", StatusByCode[ErrorCode.VALIDATION]);
      student.grupa = dto.grupa;
    }
    if (dto.universityId !== undefined) student.universityId = dto.universityId;
    if (dto.facultyId !== undefined) student.facultyId = dto.facultyId;
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async approveByFaculty(studentId: number, actorFacultyId: number): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (student.facultyId !== actorFacultyId) {
      return Err("Student ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    if (student.isApproved) return Err("Nalog studenta je već odobren", StatusByCode[ErrorCode.CONFLICT]);
    return this.studentRepo.setApproved(studentId, true);
  }

  async deactivate(studentId: number, password: string): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return result;
    const match = await bcrypt.compare(password, result.value.passwordHash);
    if (!match) return Err("Pogrešna lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const student = result.value;
    student.isActive = false;
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async requestPasswordReset(email: string): Promise<Result<void>> {
    const emailResult = await this.studentRepo.findByEmail(email);
    if (!emailResult.ok) return emailResult;
    if (!emailResult.value) return Ok(undefined); // silent — ne otkrivamo da email ne postoji
    const token = crypto.randomUUID();
    const valkey = getValkeyClient();
    await valkey.setex(`pwd-reset:${token}`, 1800, JSON.stringify({ email, role: "student" }));
    const resetLink = `${CLIENT_URL}/reset-password?token=${token}`;
    // Non-blocking: mail-api can take up to 15s; waitUntil keeps the Vercel
    // invocation alive after the response so the send still completes.
    runInBackground("password-reset-email", this.emailService.sendPasswordResetLink(email, resetLink));
    return Ok(undefined);
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>> {
    if (newPassword.length < 8)
      return Err("Nova lozinka mora imati najmanje 8 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    const valkey = getValkeyClient();
    const raw = await valkey.get(`pwd-reset:${token}`);
    if (!raw) return Err("Token je nevažeći ili je istekao", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const { email, role } = JSON.parse(raw) as { email: string; role: string };
    // Check role BEFORE deleting — if this token belongs to another role,
    // return silently so the facade can pass it to the correct service.
    if (role !== "student") return Err("Token nije validan za ovaj nalog", StatusByCode[ErrorCode.UNAUTHORIZED]);
    // Only delete once we know this service owns the token.
    await valkey.del(`pwd-reset:${token}`);
    const studentResult = await this.studentRepo.findByEmail(email);
    if (!studentResult.ok) return studentResult;
    if (!studentResult.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const student = studentResult.value;
    student.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }
}
