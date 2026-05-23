import jwt from "jsonwebtoken";
import type { Result } from "../../../shared/result";
import { Err, Ok } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { ITwoFactorService, TotpSetupResult } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ISuperAdminRepository } from "../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { AdminProfileDto, AdminTotpConfirmResult } from "../../../Domain/services/auth/IAuthService";
import { JWT_SECRET } from "../../../shared/config";

export interface IAdminAuthService {
  getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>>;
  initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>>;
}

export class AdminAuthService implements IAdminAuthService {
  constructor(
    private readonly twoFactorService: ITwoFactorService,
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
  ) {}

  async getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>> {
    if (role === "super_admin") {
      const result = await this.superAdminRepo.findById(userId);
      if (!result.ok) return result;
      if (!result.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
      return Ok(safe as AdminProfileDto);
    }
    const result = await this.facultyManagerRepo.findById(userId);
    if (!result.ok) return result;
    if (!result.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
    return Ok(safe as AdminProfileDto);
  }

  async initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>> {
    let email: string;
    if (role === "faculty_manager") {
      const fmResult = await this.facultyManagerRepo.findById(userId);
      if (!fmResult.ok || !fmResult.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = fmResult.value.email;
    } else {
      const saResult = await this.superAdminRepo.findById(userId);
      if (!saResult.ok || !saResult.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = saResult.value.email;
    }
    return this.twoFactorService.initAdminTotpSetup(userId, email);
  }

  async confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>> {
    const result = await this.twoFactorService.confirmAdminTotpSetup(userId, totpCode);
    if (!result.ok) return result;
    const { hashedCodes, secret, plainCodes } = result.value;

    if (role === "faculty_manager") {
      await this.facultyManagerRepo.updateTotp(userId, secret, JSON.stringify(hashedCodes));
      const fmResult = await this.facultyManagerRepo.findById(userId);
      if (!fmResult.ok || !fmResult.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const fm = fmResult.value;
      let fmPlan = "starter";
      let facShortName: string | null = null, facName: string | null = null;
      let univId: number | null = null, univShortName: string | null = null, univName: string | null = null;
      let facLogoUrl: string | null = null;
      const fac = await this.facultyRepo.findById(fm.facultyId);
      if (fac.ok && fac.value) {
        facShortName = fac.value.shortName ?? null;
        facName = fac.value.name ?? null;
        facLogoUrl = fac.value.logoUrl ?? null;
        univId = fac.value.universityId ?? null;
        if (fac.value.licenseActive && (!fac.value.licenseExpiresAt || fac.value.licenseExpiresAt > new Date())) {
          fmPlan = fac.value.plan ?? "starter";
        }
      }
      if (univId) {
        const univ = await this.universityRepo.findById(univId);
        if (univ.ok && univ.value) {
          univShortName = univ.value.shortName ?? null;
          univName = univ.value.name ?? null;
          if (fmPlan === "starter" && univ.value.licenseActive && (!univ.value.licenseExpiresAt || univ.value.licenseExpiresAt > new Date())) {
            fmPlan = univ.value.plan ?? "starter";
          }
        }
      }
      const token = jwt.sign(
        { sub: fm.id, email: fm.email, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, plan: fmPlan, universityId: univId, universityShortName: univShortName, universityName: univName, facultyId: fm.facultyId, facultyShortName: facShortName, facultyName: facName, departmentId: null, chairId: null, facultyLogoUrl: facLogoUrl },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      return Ok({ token, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, recoveryCodes: plainCodes });
    }

    await this.superAdminRepo.updateTotp(userId, secret, JSON.stringify(hashedCodes));
    const saResult = await this.superAdminRepo.findById(userId);
    if (!saResult.ok || !saResult.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const sa = saResult.value;
    const token = jwt.sign(
      { sub: sa.id, email: sa.email, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, plan: "institution", universityId: null, universityShortName: null, universityName: null, facultyId: null, facultyShortName: null, facultyName: null, departmentId: null, chairId: null },
      JWT_SECRET,
      { expiresIn: "8h" },
    );
    return Ok({ token, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, recoveryCodes: plainCodes });
  }
}
