// Prikaz aktivne sesije unutar podsekcije Bezbednost u Nalogu.
import { useEffect, useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import {
  CurrentSessionCard,
  LogoutPanel,
  SecurityIntro,
  formatExpiresIn,
  parseCurrentSession,
  type LogoutState,
  type SessionInfo,
} from "./sessions-subsection";

type SessionsSubSectionProps = {
  onBack: () => void;
};

export function SessionsSubSection({ onBack }: SessionsSubSectionProps) {
  const { t } = useNamespace("misc");
  const { user, logout } = useAuth();
  const [currentSession] = useState<SessionInfo | null>(() => {
    const token = localStorage.getItem("token");
    return token ? parseCurrentSession(token) : null;
  });
  const [logoutState, setLogoutState] = useState<LogoutState>("idle");
  const [timeRemaining, setTimeRemaining] = useState("");

  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt, t));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession, t]);

  const handleLogout = async () => {
    if (logoutState !== "confirming") {
      setLogoutState("confirming");
      return;
    }

    setLogoutState("loading");
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setLogoutState("done");
      setTimeout(() => logout(), 1500);
    } catch {
      setLogoutState("idle");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <SecurityIntro t={t} />
      <CurrentSessionCard session={currentSession} timeRemaining={timeRemaining} user={user} t={t} />
      <LogoutPanel logoutState={logoutState} t={t} onBack={onBack} onLogout={handleLogout} />
    </div>
  );
}
