import type { Chair } from "./chairTypes";
import type { Department } from "./departmentTypes";
import type { Faculty } from "./facultyTypes";
import type { University } from "./universityTypes";

/** Which edit dialog is open, and for which record. */
export type InstitutionDialog =
  | { type: "createUniversity" }
  | { type: "editUniversity"; university: University }
  | { type: "createFaculty"; universityId: number }
  | { type: "editFaculty"; faculty: Faculty }
  | { type: "createDepartment"; facultyId: number }
  | { type: "editDepartment"; department: Department }
  | { type: "createChair"; departmentId: number }
  | { type: "editChair"; chair: Chair };

/** A record waiting for a yes before it is removed, archived or restored. */
export type InstitutionConfirm =
  | { type: "deleteUniversity"; university: University }
  | { type: "deleteFaculty"; faculty: Faculty }
  | { type: "archiveDepartment"; department: Department }
  | { type: "archiveChair"; chair: Chair };

export interface InstitutionForm {
  name: string;
  shortName: string;
  city: string;
}

export interface InstitutionActions {
  openDialog: (dialog: InstitutionDialog) => void;
  confirm: (target: InstitutionConfirm) => void;
  editLogo: (faculty: Faculty) => void;
}
