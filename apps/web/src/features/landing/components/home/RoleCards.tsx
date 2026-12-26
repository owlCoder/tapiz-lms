import { CheckCircle, GraduationCap, University, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../site/SectionTitle";
import { RoleVisual, type HomeRole } from "./RoleVisual";

const ROLES: ReadonlyArray<readonly [HomeRole, typeof Users]> = [
  ["students", GraduationCap],
  ["teachers", Users],
  ["institutions", University],
];

export function RoleCards() {
  const { t } = useNamespace("landing");

  return (
    <section id="roles" className="site-wrap site-section" aria-labelledby="roles-title">
      <SectionTitle
        id="roles-title"
        icon={<Users size={13} />}
        eyebrow={t("navbar.roles")}
        title={t("home.roles.title")}
        text={t("home.roles.text")}
      />
      <div className="home-roles">
        {ROLES.map(([role, Icon]) => (
          <article key={role} className="home-card">
            <header>
              <span className="home-icon" aria-hidden="true"><Icon size={20} /></span>
              <h3>{t(`home.roles.${role}.title`)}</h3>
            </header>
            <RoleVisual role={role} />
            <ul className="home-checks">
              {(t(`home.roles.${role}.points`, { returnObjects: true }) as string[]).map((point) => (
                <li key={point}>
                  <CheckCircle size={16} aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
