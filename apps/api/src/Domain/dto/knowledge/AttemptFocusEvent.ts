/**
 * One recorded departure from a lockdown-mode attempt (#41).
 *
 * WHY `kind` IS NOT JUST "left": the browser cannot tell why focus was lost, but it can tell WHICH
 * event fired, and the two carry very different weight. Exiting fullscreen is a deliberate act;
 * `visibilitychange` also fires for an incoming call or an OS notification banner. Recording which
 * one happened lets an assistant read the difference instead of guessing from a bare count.
 */
export type AttemptFocusEventKind = "fullscreen-exit" | "visibility-hidden" | "window-blur";

export interface AttemptFocusEvent {
  /** When the student left, ISO-8601. Server-assigned — see AttemptFocusService for why. */
  at: string;
  kind: AttemptFocusEventKind;
  /**
   * How long they were away, in milliseconds, or `null` if they had not returned when this was
   * recorded. Duration is what separates a notification banner from a genuine absence, so a count
   * without it is close to unreadable.
   */
  awayMs: number | null;
}
