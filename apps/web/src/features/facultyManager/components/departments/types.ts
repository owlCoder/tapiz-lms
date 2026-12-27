export interface FMDepartment {
  id: number;
  name: string;
  shortName: string | null;
}

export interface FMChair {
  id: number;
  name: string;
  shortName: string | null;
}

export interface FMAssistantRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive?: boolean;
  departmentId?: number | null;
  chairId?: number | null;
}

export interface AssignItem {
  id: number;
  title: string;
  meta: string;
}
