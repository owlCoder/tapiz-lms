import { useAuth } from "../../auth";
import { DEFAULT_DASHBOARD_LAYOUT, dashboardLayoutSchema } from "../dashboardLayout";
import { useUserPref } from "./useUserPref";

/** The signed-in user's home page customization (each role's dashboard is keyed by the role). */
export function useHomeLayout() {
  const { user } = useAuth();
  const [layout, setLayout] = useUserPref(`dashboard:${user?.role ?? "none"}`, dashboardLayoutSchema, DEFAULT_DASHBOARD_LAYOUT);
  const isCustomized = layout.order.length > 0 || layout.hidden.length > 0 || layout.shortcuts !== null;
  return { isCustomized, reset: () => setLayout(null) };
}
