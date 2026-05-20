export interface FMDeptOption { id: number; name: string; shortName: string | null; }
export interface FMChairOption { id: number; name: string; shortName: string | null; }

export const EMPTY_FM_ASSISTANT_CREATE = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  departmentId: "" as string,
  chairId: "" as string,
};

export interface FMAssistantEditForm {
  firstName: string;
  lastName: string;
  email: string;
  departmentId: string;
  chairId: string;
}

export const EMPTY_FM_ASSISTANT_EDIT: FMAssistantEditForm = {
  firstName: "",
  lastName: "",
  email: "",
  departmentId: "",
  chairId: "",
};

