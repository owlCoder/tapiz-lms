import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { RoleDemoSwitcher } from "../RoleDemoSwitcher";
import { RoleFeatureList } from "../RoleFeatureList";
import type { ProductTourRoleId } from "../../models/productTourRoles";

export function RoleTourSection({ role }: { role: ProductTourRoleId }) {
  const { t } = useNamespace("productTour");
  const groups = t(`roles.${role}.groups`, { returnObjects: true }) as string[];

  return (
    <article className="lp-integration-panel lp-tour-panel">
      <SectionHeader
        eyebrow={t(`roles.${role}.label`)}
        title={t(`roles.${role}.tabTitle`)}
        description={t(`roles.${role}.description`)}
        align="center"
      />

      <RoleDemoSwitcher role={role} />

      <RoleFeatureList items={groups} />
    </article>
  );
}
