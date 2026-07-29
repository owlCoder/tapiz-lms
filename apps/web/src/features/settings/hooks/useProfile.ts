// Hook wrapping assistant/student profile queries into a single interface.
import { useAssistantProfile, useStudentProfile } from "./useProfileQueries";
import { AssistantProfile, StudentProfile } from "../../../types/SettingsDialog";

export function useProfile(isAssistant: boolean, enabled = true) {
  const assistantQuery = useAssistantProfile(enabled && isAssistant);
  const studentQuery   = useStudentProfile(enabled && !isAssistant);

  const activeQuery = isAssistant ? assistantQuery : studentQuery;
  const { data, isLoading, isError, refetch } = activeQuery;

  return {
    profile: (data as AssistantProfile | StudentProfile | undefined) ?? null,
    loading:  isLoading,
    error: isError,
    retry: refetch,
  };
}
