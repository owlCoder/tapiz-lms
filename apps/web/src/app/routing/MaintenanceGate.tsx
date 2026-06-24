import { useAuth } from "../../features/auth";
import { useMaintenance } from "../../features/dashboard";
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

