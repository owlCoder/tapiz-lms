// Hook wrapping assistant/student profile queries into a single interface.
import { useAssistantProfile, useStudentProfile } from "./useProfileQueries";
import { AssistantProfile, StudentProfile } from "../../../types/SettingsDialog";

export function useProfile(isAssistant: boolean, enabled = true) {
  const assistantQuery = useAssistantProfile(enabled && isAssistant);
  const studentQuery   = useStudentProfile(enabled && !isAssistant);

  const { data, isLoading } = isAssistant ? assistantQuery : studentQuery;

  return {
    profile: (data as AssistantProfile | StudentProfile | undefined) ?? null,
    loading:  isLoading,
  };
}
