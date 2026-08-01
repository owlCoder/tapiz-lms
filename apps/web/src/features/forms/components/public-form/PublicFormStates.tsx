import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { Check, Clock, Link2, Send, WarningTriangle } from "@tapizlabs/ui";
import { PublicPageShell } from "../../../../shared/components/ui/PublicPageShell";
import { ThemedSplitEmptyState } from "@/shared/components/ui/ThemedSplitEmptyState";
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
  const description = showsOpenAt ? `${message} ${formatPublicFormDateTime(openAt!)}` : message;

  return (
    <PublicPageShell>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <ThemedSplitEmptyState
          icon={<Icon size={24} />}
          glyph="forms"
          title={title}
          description={description}
          aside={(
            <div>
              <h3 className="font-display text-sm font-semibold text-txt-1">{t("public.stepsTitle")}</h3>
              <div className="mt-4 grid gap-3">
                {FORM_STEP_ICONS.map((StepIcon, index) => (
                  <div key={index} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-200/55 px-3 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-300/8 text-primary-300">
                      <StepIcon size={15} />
                    </span>
                    <p className="text-xs leading-relaxed text-txt-3">{t(`public.step${index + 1}`)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        />
      </main>
    </PublicPageShell>
  );
}
