export interface FMAssistantRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive?: boolean;
  departmentId?: number | null;
  chairId?: number | null;
}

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
