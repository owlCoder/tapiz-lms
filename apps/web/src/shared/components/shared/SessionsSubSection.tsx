// Prikaz aktivne sesije unutar podsekcije Bezbednost u Nalogu.
import { useEffect, useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../../features/auth";
import {
  CurrentSessionCard,
  formatExpiresIn,
  parseCurrentSession,
  type SessionInfo,
} from "./sessions-subsection";

type SessionsSubSectionProps = {
  /** Resolved by the caller, which already covers all four roles. */
  roleLabel: string;
};

export function SessionsSubSection({ roleLabel }: SessionsSubSectionProps) {
  const { t } = useNamespace("misc");
  const { user } = useAuth();
  const [currentSession] = useState<SessionInfo | null>(() => {
    const token = localStorage.getItem("token");
    return token ? parseCurrentSession(token) : null;
  });
  const [timeRemaining, setTimeRemaining] = useState("");

  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt, t));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession, t]);

  return (
    <div>
      <CurrentSessionCard session={currentSession} timeRemaining={timeRemaining} user={user} roleLabel={roleLabel} t={t} />
    </div>
  );
}
