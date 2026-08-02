import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  adminService,
  type Chair,
  type Department,
  type Faculty,
  type University,
} from "../../features/admin";
import type {
  DepartmentForm,
  FacultyForm,
  LicenseForm,
  PanelMode,
  UniversityForm,
} from "./InstitutionPanelContent";

export type ArchiveTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;

export interface FacultyActions {
  onCreateFaculty: (universityId: number) => void;
  onEditFaculty: (f: Faculty) => void;
  onLicenseFaculty: (f: Faculty) => void;
  onLogoFaculty: (f: Faculty) => void;
  onDeleteFaculty: (f: Faculty) => void;
}

export interface DepartmentActions {
  openNewDept: (facultyId: number) => void;
  openEditDept: (d: Department) => void;
  openNewChair: (departmentId: number) => void;
  openEditChair: (ch: Chair) => void;
  setArchiveTarget: (t: ArchiveTarget) => void;
}

export function useInstitutionManagement() {
  const qc = useQueryClient();
  const [openUniversityIds, setOpenUniversityIds] = useState<string[]>([]);
  const [panel, setPanel] = useState<PanelMode>(null);
  const [univForm, setUnivForm] = useState<UniversityForm>({ name: "", shortName: "", city: "" });
  const [facForm, setFacForm] = useState<FacultyForm>({ name: "", shortName: "" });
  const [licForm, setLicForm] = useState<LicenseForm>({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });
  const [deptForm, setDeptForm] = useState<DepartmentForm>({ name: "", shortName: "" });
  const [deleteUniversityTarget, setDeleteUniversityTarget] = useState<University | null>(null);
  const [deleteFacultyTarget, setDeleteFacultyTarget] = useState<Faculty | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);

  const closePanel = () => setPanel(null);
  const invalidateUniversities = () => qc.invalidateQueries({ queryKey: ["admin", "universities"] });
  const invalidateFaculties = () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] });

  const createUniversityMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: univForm.name, shortName: univForm.shortName, city: univForm.city || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const updateUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: univForm.name, shortName: univForm.shortName, city: univForm.city || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const licenseUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const deleteUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => { invalidateUniversities(); setDeleteUniversityTarget(null); },
  });

  const createFacultyMutation = useMutation({
    mutationFn: (universityId: number) => adminService.createFaculty({ universityId, name: facForm.name, shortName: facForm.shortName }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const editFacultyMutation = useMutation({
    mutationFn: (facId: number) => adminService.updateFaculty(facId, { name: facForm.name, shortName: facForm.shortName }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const licenseFacultyMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const deleteFacultyMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => { invalidateFaculties(); setDeleteFacultyTarget(null); },
  });

  const createDeptMutation = useMutation({
    mutationFn: (facultyId: number) => adminService.createDepartment({ facultyId, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: (_r, facultyId) => { qc.invalidateQueries({ queryKey: ["admin", "departments", facultyId] }); closePanel(); },
  });
  const updateDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.updateDepartment(id, { name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments"] }); closePanel(); },
  });
  const archiveDeptMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveDepartment(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments"] }); setArchiveTarget(null); },
  });
  const createChairMutation = useMutation({
    mutationFn: (departmentId: number) => adminService.createChair({ departmentId, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: (_r, departmentId) => { qc.invalidateQueries({ queryKey: ["admin", "chairs", departmentId] }); closePanel(); },
  });
  const updateChairMutation = useMutation({
    mutationFn: (id: number) => adminService.updateChair(id, { name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs"] }); closePanel(); },
  });
  const archiveChairMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveChair(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs"] }); setArchiveTarget(null); },
  });

  const facultyActions: FacultyActions = {
    onCreateFaculty: (universityId) => { setFacForm({ name: "", shortName: "" }); setPanel({ type: "createFaculty", universityId }); },
    onEditFaculty: (f) => { setFacForm({ name: f.name, shortName: f.shortName }); setPanel({ type: "editFaculty", f }); },
    onLicenseFaculty: (f) => {
      setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" });
      setPanel({ type: "licenseFaculty", f });
    },
    onLogoFaculty: (f) => setPanel({ type: "logoFaculty", f }),
    onDeleteFaculty: setDeleteFacultyTarget,
  };

  const departmentActions: DepartmentActions = {
    openNewDept: (facultyId) => { setDeptForm({ name: "", shortName: "" }); setPanel({ type: "newDept", facultyId }); },
    openEditDept: (d) => { setDeptForm({ name: d.name, shortName: d.shortName ?? "" }); setPanel({ type: "editDept", item: d }); },
    openNewChair: (departmentId) => { setDeptForm({ name: "", shortName: "" }); setPanel({ type: "newChair", departmentId }); },
    openEditChair: (ch) => { setDeptForm({ name: ch.name, shortName: ch.shortName ?? "" }); setPanel({ type: "editChair", item: ch }); },
    setArchiveTarget,
  };

  const openCreateUniversity = () => { setUnivForm({ name: "", shortName: "", city: "" }); setPanel({ type: "createUniversity" }); };
  const openEditUniversity = (u: University) => { setUnivForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" }); setPanel({ type: "editUniversity", u }); };
  const openLicenseUniversity = (u: University) => {
    setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" });
    setPanel({ type: "licenseUniversity", u });
  };

  const savePanel = () => {
    switch (panel?.type) {
      case "createUniversity": return createUniversityMutation.mutate();
      case "editUniversity": return updateUniversityMutation.mutate(panel.u.id);
      case "licenseUniversity": return licenseUniversityMutation.mutate(panel.u.id);
      case "createFaculty": return createFacultyMutation.mutate(panel.universityId);
      case "editFaculty": return editFacultyMutation.mutate(panel.f.id);
      case "licenseFaculty": return licenseFacultyMutation.mutate(panel.f.id);
      case "newDept": return createDeptMutation.mutate(panel.facultyId);
      case "editDept": return updateDeptMutation.mutate(panel.item.id);
      case "newChair": return createChairMutation.mutate(panel.departmentId);
      case "editChair": return updateChairMutation.mutate(panel.item.id);
    }
  };

  return {
    openUniversityIds,
    toggleUniversity: (id: string) => setOpenUniversityIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])),
    panel,
    closePanel,
    univForm, setUnivForm,
    facForm, setFacForm,
    licForm, setLicForm,
    deptForm, setDeptForm,
    deleteUniversityTarget, setDeleteUniversityTarget,
    deleteFacultyTarget, setDeleteFacultyTarget,
    archiveTarget, setArchiveTarget,
    deleteUniversityMutation,
    deleteFacultyMutation,
    archiveDeptMutation,
    archiveChairMutation,
    facultyActions,
    departmentActions,
    openCreateUniversity,
    openEditUniversity,
    openLicenseUniversity,
    savePanel,
    savePending: createUniversityMutation.isPending || updateUniversityMutation.isPending || licenseUniversityMutation.isPending
      || createFacultyMutation.isPending || editFacultyMutation.isPending || licenseFacultyMutation.isPending
      || createDeptMutation.isPending || updateDeptMutation.isPending || createChairMutation.isPending || updateChairMutation.isPending,
    saveError: createUniversityMutation.isError || updateUniversityMutation.isError || licenseUniversityMutation.isError
      || createFacultyMutation.isError || editFacultyMutation.isError || licenseFacultyMutation.isError,
  };
}
