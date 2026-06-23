/**
 * The minimal form state needed to decide whether a student may view/submit it:
 * active flag, open window, and (optional) subject link. Kept as a named domain
 * type so the access rule isn't expressed as an inline anonymous shape.
 */
export interface FormGate {
  id: number;
  isActive: boolean;
  openAt: Date | null;
  closeAt: Date | null;
  subjectId: number | null;
}
