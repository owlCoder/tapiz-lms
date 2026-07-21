import { useTranslation } from "react-i18next";
import { InfoBanner } from "@tapizlabs/ui";
import { Mail } from "@tapizlabs/ui";
import { MailWorkspace } from "../../features/mail";
import { PlanGate } from "../../features/plan/PlanGate";

export default function MailPage() {
  const { t } = useTranslation("mail");

  return (
      <PlanGate feature="mail">
        <div className="flex w-full flex-col gap-6 pb-6 pt-4">
          <section className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm sm:p-6">
            <div aria-hidden="true" className="absolute -right-16 -top-20 z-0 h-56 w-56 rounded-full bg-primary-300/10 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
              <Mail className="absolute -bottom-8 -left-7 h-24 w-24 -rotate-12 opacity-[0.08]" />
              <Mail className="absolute -right-6 top-1/2 h-24 w-24 -translate-y-1/2 rotate-12 opacity-[0.085]" />
            </div>
            <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                  <Mail size={21} />
                </span>
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-txt-1 sm:text-3xl">{t("page.title")}</h1>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-txt-3">{t("page.subtitle")}</p>
                </div>
              </div>
              <div className="max-w-xl lg:w-[44%]">
                <InfoBanner text={t("page.info")} />
              </div>
            </div>
          </section>
          <section aria-label={t("page.title")}>
            <MailWorkspace />
          </section>
        </div>
      </PlanGate>
  );
}
