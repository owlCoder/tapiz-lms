import { useCallback } from "react";
import { DEFAULT_DASHBOARD_LAYOUT, type DashboardLayout } from "../dashboardLayout";
import { usePersonalization } from "./usePersonalization";

/** The signed-in user's home page customization; `null` restores the page as designed. */
export function useHomeLayout() {
  const { value, save } = usePersonalization();
  const layout = value.homeLayout ?? DEFAULT_DASHBOARD_LAYOUT;
  const setLayout = useCallback((next: DashboardLayout | null) => save({ homeLayout: next }), [save]);
  const isCustomized = layout.order.length > 0 || layout.hidden.length > 0 || layout.shortcuts !== null;
  return { layout, setLayout, isCustomized, reset: () => setLayout(null) };
}
