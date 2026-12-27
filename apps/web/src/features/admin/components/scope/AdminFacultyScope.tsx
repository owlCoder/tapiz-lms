import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button, EmptyState, University } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { FacultyScopeContext } from "../../../../shared/faculty-switcher/FacultyScopeContext";
import { applyFaculty, offerFaculties, readFaculty, subscribeFaculty } from "../../../../shared/faculty-switcher/store";
import { useAllFaculties, useUniversities } from "../../hooks";

interface AdminFacultyScopeProps {
  /** The faculty's own screen, the same one its manager uses. */
  children: ReactNode;
  /** The same list across all faculties, for pages that have one. */
  allView?: ReactNode;
}

/** Lets an administrator work on one faculty's screen, picked in the top bar. */
export function AdminFacultyScope({ children, allView }: AdminFacultyScopeProps) {
  const { t } = useNamespace("common");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: faculties, isLoading } = useAllFaculties();
  const { data: universities } = useUniversities();
  const { selection, appliedId } = useSyncExternalStore(subscribeFaculty, readFaculty);
  const allowAll = allView !== undefined;
  const current = faculties?.find((faculty) => faculty.id === selection) ?? (allowAll ? null : faculties?.[0] ?? null);
  const currentId = current?.id ?? null;

  const choices = useMemo(() => (faculties ?? []).map((faculty) => ({
    id: faculty.id,
    name: faculty.name,
    shortName: faculty.shortName,
    universityName: universities?.find((university) => university.id === faculty.universityId)?.shortName ?? "",
  })), [faculties, universities]);

  useEffect(() => {
    if (!choices.length) return;
    offerFaculties({ choices, allowAll });
    return () => offerFaculties(null);
  }, [choices, allowAll]);

  useEffect(() => {
    if (currentId === null || currentId === appliedId) return;
    // Lists loaded for one faculty must not show under another.
    for (const root of ["fm", "facultyManager", "faculty-analytics"]) queryClient.removeQueries({ queryKey: [root] });
    applyFaculty(currentId);
  }, [currentId, appliedId, queryClient]);

  if (isLoading) return <PageLoadingState />;
  if (!faculties?.length) {
    return (
      <EmptyState
        icon={<University size={24} />}
        title={t("facultySwitcher.emptyTitle")}
        description={t("facultySwitcher.emptyDescription")}
        action={<Button variant="primary" icon={<University size={15} />} onClick={() => navigate("/institutions")}>{t("nav.institutions")}</Button>}
      />
    );
  }
  if (!current) return <>{allView}</>;
  // The faculty screen mounts only once requests are sent for it.
  if (appliedId !== current.id) return <PageLoadingState />;
  return (
    <FacultyScopeContext.Provider key={current.id} value={{ facultyId: current.id, facultyName: current.name }}>
      {children}
    </FacultyScopeContext.Provider>
  );
}
