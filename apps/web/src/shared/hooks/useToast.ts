import { useToast as useTapizToast } from "@tapizlabs/ui";

export function useToast(durationMs = 5000) {
  const toast = useTapizToast();

  return {
    showToast: (message: string, ok: boolean) => toast.showToast(message, ok, durationMs),
  };
}
