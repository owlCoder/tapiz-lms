import { useNamespace } from "../../../../i18n/useNamespace";
import { Monitor } from "@tapizlabs/ui";
import { SectionTitle } from "../../../landing";
import { RoleDemoSwitcher } from "../RoleDemoSwitcher";
import { RoleFeatureList } from "../RoleFeatureList";
import type { ProductTourRoleId } from "../../models/productTourRoles";

export function RoleTourSection({ role }: { role: ProductTourRoleId }) {
  const { t } = useNamespace("productTour");
  const groups = t(`roles.${role}.groups`, { returnObjects: true }) as string[];

  return (
    <article className="lp-tour-panel">
      <SectionTitle
        icon={<Monitor size={13} />}
        eyebrow={t(`roles.${role}.label`)}
        title={t(`roles.${role}.tabTitle`)}
        text={t(`roles.${role}.description`)}
      />

      <RoleDemoSwitcher role={role} />

      <RoleFeatureList items={groups} />
    </article>
  );
}
