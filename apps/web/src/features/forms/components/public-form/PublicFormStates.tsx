import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { Check, Clock, Link2, Send, WarningTriangle } from "@tapizlabs/ui";
import { PublicPageShell } from "../../../../shared/components/ui/PublicPageShell";
import { PublicNotice } from "../../../../shared/components/ui/PublicNotice";
import { formatPublicFormDateTime } from "./utils";
import type { PublicFormStatus } from "./types";

const FORM_STEP_ICONS = [Link2, Check, Send] as const;

export function PublicFormLoading() {
  return (
    <PublicPageShell>
      <PageLoadingState />
    </PublicPageShell>
  );
}

type PublicFormUnavailableProps = {
  title: string;
  message: string;
  variant?: "error" | "warning" | "success";
  openAt?: string;
  status?: PublicFormStatus;
};

export function PublicFormUnavailable({ title, message, variant = "error", openAt, status }: PublicFormUnavailableProps) {
  const { t } = useTranslation("forms");
  const Icon = variant === "success" ? Check : variant === "warning" ? Clock : WarningTriangle;
  const showsOpenAt = status === "not-yet-open" && !!openAt;

  return (
    <PublicPageShell>
      <PublicNotice
        icon={<Icon size={26} />}
        tone={variant}
        title={title}
        message={showsOpenAt ? `${message} ${formatPublicFormDateTime(openAt!)}` : message}
        stepsTitle={t("public.stepsTitle")}
        steps={FORM_STEP_ICONS.map((StepIcon, index) => ({ icon: <StepIcon size={16} />, text: t(`public.step${index + 1}`) }))}
      />
    </PublicPageShell>
  );
}
