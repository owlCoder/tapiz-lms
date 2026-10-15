import bcrypt from "bcrypt";
import { Result, Ok, ErrCode } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { RegisterStudentDto } from "../../../../Domain/dto/auth/RegisterStudentDto";
import { UpdateStudentProfileDto } from "../../../../Domain/dto/auth/UpdateStudentProfileDto";
import { StudentProfileDto } from "../../../../Domain/dto/common/StudentProfileDto";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { IStudentAccountService } from "../../../../Domain/services/auth/account/IStudentAccountService";
import type { StudentEmailPreferencesDto } from "../../../../Domain/services/auth/account/IAssistantAccountService";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import type { IStudyProgramRepository } from "../../../../Domain/repositories/institution/IStudyProgramRepository";
import type { IFacultyRepository } from "../../../../Domain/repositories/institution/IFacultyRepository";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { runInBackground } from "../../../../Infrastructure/background/backgroundTask";
import { randomBytes } from "crypto";
import { SALT_ROUNDS, PUBLIC_CLIENT_URL, ALLOWED_STUDENT_EMAIL_SUFFIXES } from "../../../../shared/config";
import { StudentEmailPreferencesService } from "./StudentEmailPreferencesService";

function generateTemporaryPassword(): string {
  return randomBytes(12).toString("base64url");
}

export class StudentAccountService implements IStudentAccountService {
  private readonly emailPreferences: StudentEmailPreferencesService;

  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly emailService: IEmailService,
    private readonly studyProgramRepo?: IStudyProgramRepository,
    private readonly facultyRepo?: IFacultyRepository,
  ) {
    this.emailPreferences = new StudentEmailPreferencesService(studentRepo);
  }

  async register(dto: RegisterStudentDto): Promise<Result<void>> {
    const { studyProgramId, smer: smerDirect, indexNumber, enrollmentYear, lastName, firstName, email, password, grupa, universityId, facultyId, allowDuplicateIndex, isApproved, isActive } = dto;
    const emailLower = email.trim().toLowerCase();
    const isAcademicEmail = ALLOWED_STUDENT_EMAIL_SUFFIXES.some((suffix) => emailLower.endsWith(`.${suffix}`) || emailLower.endsWith(`@${suffix}`));
    if (!isAcademicEmail) {
      return ErrCode(MessageCode.EMAIL_DOMAIN_RESTRICTED, { domains: ALLOWED_STUDENT_EMAIL_SUFFIXES.join(", ") });
    }
    if (indexNumber < 1 || indexNumber > 300)
      return ErrCode(MessageCode.INDEX_RANGE_INVALID);
    const currentYear = new Date().getFullYear();
    if (enrollmentYear < 2012 || enrollmentYear > currentYear)
      return ErrCode(MessageCode.ENROLLMENT_YEAR_INVALID, { maxYear: currentYear });

    // Resolve study program → smer shortName (new flow), or use direct smer string (admin flow)
    let smer = smerDirect ?? "PR";
    if (studyProgramId !== undefined && this.studyProgramRepo) {
      const spResult = await this.studyProgramRepo.findById(studyProgramId);
      if (!spResult.ok) return spResult;
      if (!spResult.value || !spResult.value.isActive) {
        return ErrCode(MessageCode.SELECTED_PROGRAM_NOT_FOUND_OR_INACTIVE);
      }
      smer = spResult.value.shortName;
    }

    // One query for both checks: the API holds a single pooled connection per instance, so two
    // lookups would run back-to-back and keep it busy twice as long during registration bursts.
    const conflictResult = await this.studentRepo.findRegistrationConflicts(email, smer, indexNumber, enrollmentYear);
    if (!conflictResult.ok) return conflictResult;
    if (conflictResult.value.emailTaken) return ErrCode(MessageCode.EMAIL_ALREADY_IN_USE);
    // A matching index is normally a conflict. allowDuplicateIndex is an explicit
    // admin override for the rare but valid case of two students sharing the same
    // (smer, indexNumber, enrollmentYear) — it bypasses both this check and the
    // partial unique index (which excludes allowDuplicateIndex = TRUE rows).
    if (conflictResult.value.indexTaken && !allowDuplicateIndex)
      return ErrCode(MessageCode.INDEX_ALREADY_REGISTERED);

    if (grupa !== undefined && grupa !== null && (grupa < 1 || grupa > 100))
      return ErrCode(MessageCode.GROUP_RANGE_INVALID);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const saveResult = await this.studentRepo.save({
      smer, indexNumber, enrollmentYear, lastName, firstName, email, passwordHash,
      grupa: grupa ?? null,
      universityId: universityId ?? null,
      facultyId: facultyId ?? null,
      allowDuplicateIndex: allowDuplicateIndex ?? false,
      ...(isApproved !== undefined && { isApproved }),
      ...(isActive !== undefined && { isActive }),
    });
    if (!saveResult.ok) return saveResult;
    return Ok(undefined);
  }

  async resetPasswordByFaculty(studentId: number, actorFacultyId: number): Promise<Result<{ temporaryPassword: string }>> {
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    if (!student) return ErrCode(MessageCode.STUDENT_NOT_FOUND);
    if (student.facultyId !== actorFacultyId) return ErrCode(MessageCode.ACCESS_DENIED);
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
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    const match = await bcrypt.compare(dto.currentPassword, student.passwordHash);
    if (!match) return ErrCode(MessageCode.CURRENT_PASSWORD_INCORRECT);
    student.passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getProfile(studentId: number): Promise<Result<StudentProfileDto>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return result;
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
        return ErrCode(MessageCode.GROUP_RANGE_INVALID);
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
    if (!student) return ErrCode(MessageCode.STUDENT_NOT_FOUND);
    if (student.facultyId !== actorFacultyId) {
      return ErrCode(MessageCode.STUDENT_NOT_IN_FACULTY);
    }
    if (student.isApproved) return ErrCode(MessageCode.ACCOUNT_ALREADY_APPROVED);
    return this.studentRepo.setApproved(studentId, true);
  }

  async deactivate(studentId: number, password: string): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(studentId);
    if (!result.ok) return result;
    const match = await bcrypt.compare(password, result.value.passwordHash);
    if (!match) return ErrCode(MessageCode.INVALID_PASSWORD);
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
    // Reset always goes through the web client; the app just triggers the email.
    const resetLink = `${PUBLIC_CLIENT_URL}/reset-password?token=${token}`;
    const facultyId = emailResult.value.facultyId;
    const logoUrl = facultyId != null && this.facultyRepo
      ? await this.facultyRepo.findById(facultyId).then((r) => (r.ok ? r.value?.logoUrl ?? null : null)).catch(() => null)
      : null;
    // Non-blocking: mail-api can take up to 15s; waitUntil keeps the Vercel
    // invocation alive after the response so the send still completes.
    runInBackground("password-reset-email", this.emailService.sendPasswordResetLink(email, resetLink, logoUrl));
    return Ok(undefined);
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>> {
    const valkey = getValkeyClient();
    const raw = await valkey.get(`pwd-reset:${token}`);
    if (!raw) return ErrCode(MessageCode.INVALID_TOKEN);
    let email: string;
    let role: string;
    try {
      ({ email, role } = JSON.parse(raw) as { email: string; role: string });
    } catch {
      return ErrCode(MessageCode.INVALID_TOKEN);
    }
    // Check role BEFORE deleting — if this token belongs to another role,
    // return silently so the facade can pass it to the correct service.
    if (role !== "student") return ErrCode(MessageCode.INVALID_TOKEN_FOR_ACCOUNT);
    // Only delete once we know this service owns the token.
    await valkey.del(`pwd-reset:${token}`);
    const studentResult = await this.studentRepo.findByEmail(email);
    if (!studentResult.ok) return studentResult;
    if (!studentResult.value) return ErrCode(MessageCode.USER_NOT_FOUND);
    const student = studentResult.value;
    student.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getEmailPreferences(studentId: number): Promise<Result<StudentEmailPreferencesDto>> {
    return this.emailPreferences.get(studentId);
  }

  async updateEmailPreferences(
    studentId: number,
    dto: Partial<StudentEmailPreferencesDto>,
  ): Promise<Result<void>> {
    return this.emailPreferences.update(studentId, dto);
  }
}
