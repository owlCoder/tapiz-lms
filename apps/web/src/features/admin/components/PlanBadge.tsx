import { Badge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

export function PlanBadge({ plan }: { plan: string }) {
  const { t } = useNamespace("admin");
  const variant = plan === "institution" ? "info" : plan === "pro" ? "success" : "muted";
  const label = t(`shared.plans.${plan}`, { defaultValue: plan });

  return <Badge variant={variant}>{label}</Badge>;
}

