import { useAssistantProfile, useStudentProfile } from "./useQueries";
import { AssistantProfile } from "../types/SettingsDialog";

/**
 * Drop-in replacement for the old manual useProfile hook.
 * Backed by React Query — 2 min stale time, shared cache across settings panels.
 */
export function useProfile(isAssistant: boolean) {
  const assistantQuery = useAssistantProfile();
  const studentQuery   = useStudentProfile();

  const { data, isLoading } = isAssistant ? assistantQuery : studentQuery;

  return {
    profile: (data as AssistantProfile | undefined) ?? null,
    loading:  isLoading,
  };
}
