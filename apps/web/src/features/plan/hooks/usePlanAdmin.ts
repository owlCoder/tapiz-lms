import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { planService } from "@tapizlabs/sdk/plan";
import type { UpdatePlanDefinitionPayload } from "@tapizlabs/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";
import { useTranslation } from "react-i18next";

const QUERY_KEY = ["admin", "plan-definitions"];

export function usePlanAdmin() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation("admin");

  const plans = useQuery({
    queryKey: QUERY_KEY,
    queryFn: planService.adminListPlans,
    staleTime: 5 * 60 * 1000,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdatePlanDefinitionPayload }) =>
      planService.adminUpdatePlan(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["plan-catalog"] });
      showToast(t("plans.toastUpdated"), true);
    },
    onError: () => showToast(t("plans.toastUpdateError"), false),
  });

  return { plans, update };
}
