import { useNamespace } from "../../../i18n/useNamespace";

export function PlanBadge({ plan }: { plan: string }) {
  const { t } = useNamespace("admin");
  const cls =
    plan === "institution"
      ? "bg-primary-300/20 text-primary-300"
      : plan === "pro"
        ? "bg-signal-400/20 text-signal-400"
        : "bg-ink-400/60 text-txt-4";
  const label = t(`shared.plans.${plan}`, { defaultValue: plan });

  return (
    <span className={`inline-block font-semibold text-[11px] px-2 py-0.5 ${cls}`}>
      {label}
    </span>
  );
}

