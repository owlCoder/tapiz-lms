import { useState } from "react";
import { Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SectionTitle } from "../../landing";
import { PRODUCT_TOUR_ROLE_IDS, type ProductTourRoleId } from "../models/productTourRoles";
import { ProductTourSectionsSwitcher } from "./ProductTourSectionsSwitcher";
import { ProductTourTabsNav } from "./ProductTourTabsNav";
import "../styles/tour.css";

/** The demo on the landing page: pick a role, try its screens. */
export function ProductTourDemo() {
  const { t } = useNamespace("productTour");
  const [role, setRole] = useState<ProductTourRoleId>(PRODUCT_TOUR_ROLE_IDS[0]);

  return (
    <section id="demo" className="site-wrap site-section">
      <SectionTitle icon={<Play size={12} />} eyebrow={t("section.eyebrow")} title={t("section.title")} text={t("section.text")} />
      <ProductTourTabsNav activeRole={role} onChange={setRole} />
      <ProductTourSectionsSwitcher activeRole={role} />
    </section>
  );
}
