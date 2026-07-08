import { useAuth } from "../../features/auth/hooks/useAuth";
import { useMaintenance } from "../../features/dashboard/hooks/useMaintenance";
import MaintenancePage from "../../pages/public/MaintenancePage";

interface MaintenanceGateProps {
  children: React.ReactNode;
}

export function MaintenanceGate({ children }: MaintenanceGateProps) {
  const { isActive, activatedBy } = useMaintenance();
  const { user } = useAuth();
  if (isActive && (!user || user.sub !== activatedBy)) return <MaintenancePage />;
  return <>{children}</>;
}

