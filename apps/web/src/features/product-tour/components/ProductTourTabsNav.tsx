import { GraduationCap, Shield, UserCog, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PRODUCT_TOUR_ROLE_IDS, type ProductTourRoleId } from "../models/productTourRoles";

const TAB_ICONS: Record<ProductTourRoleId, typeof Users> = {
  student: GraduationCap,
  assistant: Users,
  facultyManager: UserCog,
  admin: Shield,
};

export function ProductTourTabsNav({ activeRole, onChange }: { activeRole: ProductTourRoleId; onChange: (id: ProductTourRoleId) => void }) {
  const { t } = useNamespace("productTour");

  return (
    <div className="tour-roles" role="tablist">
      {PRODUCT_TOUR_ROLE_IDS.map((id) => {
        const Icon = TAB_ICONS[id];
        const isActive = id === activeRole;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={isActive ? "is-active" : ""}
            onClick={() => onChange(id)}
          >
            <i aria-hidden="true"><Icon size={20} /></i>
            <span>
              <strong>{t(`roles.${id}.label`)}</strong>
              <small>{t(`roles.${id}.tabTitle`)}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
