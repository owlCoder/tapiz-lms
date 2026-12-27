import { useNamespace } from "../../../../i18n/useNamespace";
import { RoleDemoSwitcher } from "../RoleDemoSwitcher";
import { RoleFeatureList } from "../RoleFeatureList";
import type { ProductTourRoleId } from "../../models/productTourRoles";

export function RoleTourSection({ role }: { role: ProductTourRoleId }) {
  const { t } = useNamespace("productTour");
  const groups = t(`roles.${role}.groups`, { returnObjects: true }) as string[];

  return (
    <article className="lp-tour-panel">
      <p className="lp-tour-role-lead">{t(`roles.${role}.description`)}</p>
      <RoleDemoSwitcher role={role} />
      <RoleFeatureList items={groups} />
    </article>
  );
}
