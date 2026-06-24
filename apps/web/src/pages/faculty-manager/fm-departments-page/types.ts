import type { FMChair, FMDepartment } from "../../../features/facultyManager";

export const EMPTY_NAME_FORM = { name: "", shortName: "" };

export type DeleteTarget =
  | { type: "dept"; item: FMDepartment }
  | { type: "chair"; item: FMChair }
  | null;
