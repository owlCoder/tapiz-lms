import { useMemo } from "react";
import type { FacultyManager } from "../../../features/admin/components/managers/ManagerTableRow";
import type { Faculty } from "./types";

interface Params {
  managers: FacultyManager[];
  filterUnivId: number | null;
  filterFacId: number | null;
  filterFaculties: Faculty[];
  search: string;
  allFaculties: Faculty[];
}

export function useFacultyManagersView({
  managers,
  filterUnivId,
  filterFacId,
  filterFaculties,
  search,
  allFaculties,
}: Params) {
  const facultyLabel = useMemo(
    () => (facultyId: number) => {
      const faculty = allFaculties.find((item) => item.id === facultyId);
      return faculty ? faculty.shortName : `F${facultyId}`;
    },
    [allFaculties],
  );

  const filtered = useMemo(() => {
    let list = managers;

    if (filterFacId) {
      list = list.filter((manager) => manager.facultyId === filterFacId);
    } else if (filterUnivId) {
      const facultyIds = new Set(filterFaculties.map((faculty) => faculty.id));
      list = list.filter((manager) => facultyIds.has(manager.facultyId));
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter((manager) =>
        `${manager.firstName} ${manager.lastName}`.toLowerCase().includes(query) ||
        manager.email.toLowerCase().includes(query),
      );
    }

    return list;
  }, [managers, filterUnivId, filterFacId, filterFaculties, search]);

  return { filtered, facultyLabel };
}
