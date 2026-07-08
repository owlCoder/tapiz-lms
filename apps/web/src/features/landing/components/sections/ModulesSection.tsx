import { Book, Check, CheckSquare, FormIcon, Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { Eyebrow } from "../primitives/Eyebrow";
import { LandingButton } from "../primitives/LandingButton";

type ModuleCard = { icon: React.ReactNode; badge: string; title: string; description: string; points: string[]; href: string; cta: string };

export function ModulesSection() {
  const { t } = useNamespace("landing");

  const modules: ModuleCard[] = [
    {
      icon: <Mail size={22} />,
      badge: t("modules.mail.badge"),
      title: t("modules.mail.title"),
      description: t("modules.mail.description"),
      points: t("modules.mail.points", { returnObjects: true }) as string[],
      href: "/assistant/mail",
      cta: t("modules.mail.cta"),
    },
    {
      icon: <FormIcon size={22} />,
      badge: t("modules.forms.badge"),
      title: t("modules.forms.title"),
      description: t("modules.forms.description"),
      points: t("modules.forms.points", { returnObjects: true }) as string[],
      href: "/assistant/forms",
      cta: t("modules.forms.cta"),
    },
    {
      icon: <Book size={22} />,
      badge: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      description: t("modules.docs.description"),
      points: t("modules.docs.points", { returnObjects: true }) as string[],
      href: "/assistant/documents",
      cta: t("modules.docs.cta"),
    },
    {
      icon: <CheckSquare size={22} />,
      badge: t("modules.knowledge.badge"),
      title: t("modules.knowledge.title"),
      description: t("modules.knowledge.description"),
      points: t("modules.knowledge.points", { returnObjects: true }) as string[],
      href: "/assistant/knowledge",
      cta: t("modules.knowledge.cta"),
    },
  ];

  return (
    <section id="modules" className="lp-section lp-modules-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("modules.kicker")} title={t("modules.headline")} description={t("modules.description")} align="center" />
        <div className="lp-module-grid">
          {modules.map((module) => (
            <article key={module.badge} className="lp-module-card">
              <div>
                <div className="lp-feature-icon">{module.icon}</div>
                <Eyebrow>{module.badge}</Eyebrow>
                <h3>{module.title}</h3>
                <p>{module.description}</p>
                <ul>
                  {module.points.map((point) => <li key={point}><Check size={14} />{point}</li>)}
                </ul>
              </div>
              <LandingButton href={module.href} variant="secondary" className="lp-full-button">{module.cta}</LandingButton>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
