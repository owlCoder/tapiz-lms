import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService, type DigestCadence } from "@tapizlabs/sdk/auth";

/**
 * The union of both audiences' preferences. `sessionSummaryEmailEnabled` is simply absent for a
 * student, which is what lets one query and one mutation serve both: the difference between the
 * audiences is which endpoint answers, not how any of it behaves.
 */
interface EmailPreferences {
  digestCadence: DigestCadence;
  sessionSummaryEmailEnabled?: boolean;
}

export function useEmailPreferences(isAssistant: boolean) {
  const qc = useQueryClient();
  const queryKey = ["auth", isAssistant ? "assistant-email-preferences" : "student-email-preferences"];

  const query = useQuery<EmailPreferences>({
    queryKey,
    queryFn: () =>
      (isAssistant
        ? authService.getAssistantEmailPreferences()
        : authService.getStudentEmailPreferences()
      ).then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<EmailPreferences>) =>
      isAssistant
        ? authService.updateAssistantEmailPreferences(patch)
        // A student has no session summary to send, and the endpoint would reject the extra key.
        : authService.updateStudentEmailPreferences({ digestCadence: patch.digestCadence }),
    // Optimistic, with the previous value restored on failure: a toggle that visibly springs back
    // is how the user learns the change did not take, alongside the message below it.
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<EmailPreferences>(queryKey);
      qc.setQueryData<EmailPreferences>(queryKey, (p) => (p ? { ...p, ...patch } : p));
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) qc.setQueryData(queryKey, context.previous);
    },
  });

  return { query, mutation };
}
