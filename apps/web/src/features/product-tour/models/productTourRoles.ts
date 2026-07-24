export const PRODUCT_TOUR_ROLE_IDS = ["student", "assistant", "facultyManager", "admin"] as const;

export type ProductTourRoleId = (typeof PRODUCT_TOUR_ROLE_IDS)[number];

export function isProductTourRoleId(value: string): value is ProductTourRoleId {
  return (PRODUCT_TOUR_ROLE_IDS as readonly string[]).includes(value);
}
