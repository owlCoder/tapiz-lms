import { useQuery } from "@tanstack/react-query";
import { facultyManagerService, type StudyProgram } from "@tapizlabs/sdk/faculty-manager";

/** The faculty's study programmes (smer codes) for pickers; shares its cache with the subjects page. */
export function useStudyProgramOptions() {
  return useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    staleTime: 5 * 60 * 1000,
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });
}
