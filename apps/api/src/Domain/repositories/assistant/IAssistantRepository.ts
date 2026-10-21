import { Result } from "../../../shared/result";
import { Assistant } from "../../models/Assistant";
import { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { InstitutionLinkDto } from "../../dto/common/InstitutionLinkDto";
import { DigestCadence } from "../../models/DigestCadence";

export interface AssistantEmailPreferences {
  sessionSummaryEmailEnabled: boolean;
  /** @deprecated Superseded by `digestCadence` (#71); written in lockstep until it is dropped. */
  weeklyDigestEmailEnabled: boolean;
  digestCadence: DigestCadence;
}

export type AssistantEmailPreferencesUpdate = Partial<AssistantEmailPreferences>;

export interface IAssistantRepository {
  findByEmail(email: string): Promise<Result<Assistant | null>>;
  findById(id: number): Promise<Result<Assistant>>;
  findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  findAllPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "facultyId" | "universityId">>>>;
  save(assistant: Partial<Assistant>): Promise<Result<Assistant>>;
  update(assistant: Assistant): Promise<Result<Assistant>>;
  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>>;
  updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>>;
  updateEmailPreferences(id: number, data: AssistantEmailPreferencesUpdate): Promise<Result<void>>;
  getEmailPreferences(id: number): Promise<Result<AssistantEmailPreferences | null>>;
  /** null when the assistant does not exist. */
  getIdleLockMinutes(id: number): Promise<Result<number | null>>;
  updateIdleLockMinutes(id: number, minutes: number): Promise<Result<void>>;
  /** Active assistants opted into the weekly digest — a single filtered query instead of findAll() + N getEmailPreferences() calls. */
  findWeeklyDigestRecipients(): Promise<Result<Pick<Assistant, "id" | "email">[]>>;
  deactivate(id: number): Promise<Result<void>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
  updateInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>>;
  findByFaculty(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>>;
}
