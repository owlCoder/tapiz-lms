import type { Result } from "../../../shared/result";
import type { UserRole } from "../../types";

export interface SubjectArchive {
  zip: Uint8Array;
  fileName: string;
}

export interface ArchiveRequester {
  id: number;
  role: UserRole;
}

export interface IMaterialArchiveService {
  /**
   * Downloads every attachment of the subject's materials and packs them into
   * a single ZIP. Students must be enrolled (and only get currently visible
   * materials); assistants must be assigned to the subject.
   */
  buildSubjectArchive(subjectId: number, requester: ArchiveRequester): Promise<Result<SubjectArchive>>;
}
