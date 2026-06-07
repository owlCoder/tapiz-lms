import { FileText, FormIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ModuleCard } from "./ModuleCard";

export function ProductModulesSection() {
  const { t } = useNamespace("landing");

  return (
    <section className="bg-ink-100 px-4 py-12 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 max-w-2xl">
          <div className="kicker mb-3 text-primary-300">{t("modules.kicker")}</div>
          <h2 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold leading-tight tracking-[-0.03em] text-txt-1">
            {t("modules.headline")}
          </h2>
          <p className="mt-3 text-sm text-txt-3">{t("modules.description")}</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <ModuleCard
            badge={t("modules.forms.badge")}
            title={t("modules.forms.title")}
            description={t("modules.forms.description")}
            points={t("modules.forms.points", { returnObjects: true }) as string[]}
            cta={t("modules.forms.cta")}
            icon={<FormIcon size={22} />}
            accent="#D4537E"
          />
          <ModuleCard
            badge={t("modules.docs.badge")}
            title={t("modules.docs.title")}
            description={t("modules.docs.description")}
            points={t("modules.docs.points", { returnObjects: true }) as string[]}
            cta={t("modules.docs.cta")}
            icon={<FileText size={22} />}
            accent="#1D9E75"
          />
        </div>
      </div>
    </section>
  );
}
