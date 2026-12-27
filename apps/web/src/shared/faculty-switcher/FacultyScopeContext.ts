import { createContext } from "react";

export interface FacultyScope {
  facultyId: number | null;
  facultyName: string | null;
}

export const FacultyScopeContext = createContext<FacultyScope | null>(null);
