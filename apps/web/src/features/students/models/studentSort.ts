/** Columns the server can order the registered students by. */
export type StudentSortKey = "lastName" | "indexNumber" | "grupa";

export interface StudentSort {
  key: StudentSortKey;
  descending: boolean;
}
