import type { ProductTourRoleId } from "../models/productTourRoles";
import { RoleTourSection } from "./sections/RoleTourSection";

export function ProductTourSectionsSwitcher({ activeRole }: { activeRole: ProductTourRoleId }) {
  return (
    <div className="lp-tour-fade" key={activeRole}>
      <RoleTourSection role={activeRole} />
    </div>
  );
}
