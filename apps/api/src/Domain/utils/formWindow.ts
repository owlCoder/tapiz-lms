import { MessageCode } from "../../shared/errorCode";

/**
 * Canonical "is this form open right now" rule, defined once so the service gate
 * and the persistence-side SQL filter (FormStudentRepository.listOpenForSubject)
 * cannot drift: a form is open when it is active and `now` is within
 * [openAt, closeAt] (null bounds = unbounded).
 *
 * Returns null when open, or the specific MessageCode explaining why it is not —
 * so callers map closed/not-yet-open to distinct errors.
 */
export function formWindowError(
  form: { isActive: boolean; openAt: Date | null; closeAt: Date | null },
  now: Date = new Date(),
): MessageCode | null {
  if (!form.isActive) return MessageCode.FORM_NOT_AVAILABLE;
  if (form.openAt && now < form.openAt) return MessageCode.FORM_NOT_OPEN_YET;
  if (form.closeAt && now > form.closeAt) return MessageCode.FORM_CLOSED;
  return null;
}
