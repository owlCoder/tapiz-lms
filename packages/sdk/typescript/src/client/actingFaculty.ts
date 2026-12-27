/**
 * The faculty a super admin is working in. Faculty-scoped endpoints read it from a header; the
 * API ignores it for everyone else, whose faculty comes from the token.
 */
let facultyId: number | null = null;

export const getActingFaculty = (): number | null => facultyId;

export function setActingFaculty(id: number | null): void {
  facultyId = id;
}
