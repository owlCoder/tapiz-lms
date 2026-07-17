import { useOnlineStatus } from "../../shared/hooks/useOnlineStatus";
import OfflinePage from "../../pages/public/OfflinePage";

interface OfflineGateProps {
  children: React.ReactNode;
}

export function OfflineGate({ children }: OfflineGateProps) {
  const isOnline = useOnlineStatus();
  if (!isOnline) return <OfflinePage />;
  return <>{children}</>;
}
