import { useContext } from "react";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { FacultyScopeContext, type FacultyScope } from "./FacultyScopeContext";

/** The faculty a faculty screen is about: the manager's own, or the one an administrator picked. */
export function useFacultyScope(): FacultyScope {
  const picked = useContext(FacultyScopeContext);
  const { user } = useAuth();
  return picked ?? { facultyId: user?.facultyId ?? null, facultyName: user?.facultyName ?? null };
}
