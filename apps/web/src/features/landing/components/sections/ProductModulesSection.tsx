import { FileText, FormIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ModuleCard } from "./ModuleCard";

export function ProductModulesSection() {
  const { t } = useNamespace("landing");

  return (
    <section className="landing-section px-4 py-16 sm:px-6 sm:py-24">
      <div className="landing-container">
        <div className="mb-12 max-w-3xl">
          <div className="landing-eyebrow mb-3">{t("modules.kicker")}</div>
          <h2 className="landing-headline text-[clamp(2rem,4.2vw,3.6rem)]">
            {t("modules.headline")}
          </h2>
          <p className="landing-copy mt-4 max-w-2xl text-base">{t("modules.description")}</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <ModuleCard
            badge={t("modules.forms.badge")}
            title={t("modules.forms.title")}
            description={t("modules.forms.description")}
            points={t("modules.forms.points", { returnObjects: true }) as string[]}
            cta={t("modules.forms.cta")}
            icon={<FormIcon size={22} />}
            accent="var(--color-primary-400)"
          />
          <ModuleCard
            badge={t("modules.docs.badge")}
            title={t("modules.docs.title")}
            description={t("modules.docs.description")}
            points={t("modules.docs.points", { returnObjects: true }) as string[]}
            cta={t("modules.docs.cta")}
            icon={<FileText size={22} />}
            accent="var(--color-good)"
          />
        </div>
      </div>
    </section>
  );
}
