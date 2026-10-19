import type { Session } from "../../shared/models/Session";
import { formatDate } from "../../utils/date";

/** Keep co-assistants' identically numbered sessions distinguishable in every picker. */
export function sessionOptionDetails(session: Session): string {
  const assistant = session.assistant;
  return [assistant && `${assistant.firstName} ${assistant.lastName}`.trim(), formatDate(session.createdAt)]
    .filter(Boolean).join(" · ");
}
