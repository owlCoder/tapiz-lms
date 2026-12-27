import { useQuery } from "@tanstack/react-query";
import { academicCalendarService } from "@tapizlabs/sdk/academic-calendar";
import { useAuth } from "../../auth";

/** The calendar of the signed-in user's faculty: periods, breaks and categories. */
export function useFacultyCalendar() {
  const { user } = useAuth();
  const facultyId = user?.facultyId ?? null;
  return useQuery({
    queryKey: ["academic-calendar", "faculty", facultyId, "current"],
    queryFn: () =>
      academicCalendarService.list({ type: "faculty", id: facultyId! }).then((response) => response.data),
    enabled: facultyId !== null,
    staleTime: 60 * 60 * 1000,
  });
}
