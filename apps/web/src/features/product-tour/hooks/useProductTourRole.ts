import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { isProductTourRoleId, PRODUCT_TOUR_ROLE_IDS, type ProductTourRoleId } from "../models/productTourRoles";

function roleFromHash(hash: string): ProductTourRoleId {
  const id = hash.replace(/^#/, "");
  return isProductTourRoleId(id) ? id : PRODUCT_TOUR_ROLE_IDS[0];
}

export function useProductTourRole() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeRole = roleFromHash(location.hash);

  const setActiveRole = useCallback((id: ProductTourRoleId) => {
    navigate({ hash: `#${id}` }, { replace: true });
  }, [navigate]);

  return { activeRole, setActiveRole };
}
