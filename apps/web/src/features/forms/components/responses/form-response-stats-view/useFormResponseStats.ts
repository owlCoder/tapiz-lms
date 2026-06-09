import { useEffect, useState } from "react";
import type { FormResponseStatsDto } from "../../../models/FormResponseStats";
import { formService } from "@tapizlabs/sdk/resources/forms/formService";

export function useFormResponseStats(formId: number) {
  const [stats, setStats] = useState<FormResponseStatsDto | null>(null);
  const [loading, setLoading] = useState(formId > 0);

  useEffect(() => {
    if (formId <= 0) return;
    let active = true;

    formService.getResponseStats(formId)
      .then((response) => {
        if (active) setStats(response.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [formId]);

  return { stats, loading };
}
