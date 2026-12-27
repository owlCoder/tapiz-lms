import { useState } from "react";
import { useMutation, type QueryClient } from "@tanstack/react-query";
import { facultyManagerService, type FMChair, type FMDepartment } from "../../../features/facultyManager";
import { EMPTY_NAME_FORM, type DeleteTarget } from "./types";

interface Params {
  queryClient: QueryClient;
  /** Shown until a department is picked, so the page never opens half empty. */
  firstDepartmentId: number | null;
}

export function useFMDepartmentsPageActions({ queryClient, firstDepartmentId }: Params) {
  const [pickedDept, setSelectedDept] = useState<number | null>(null);
  const selectedDept = pickedDept ?? firstDepartmentId;
  const [selectedChair, setSelectedChair] = useState<number | null>(null);
  const [showDeptCreate, setShowDeptCreate] = useState(false);
  const [showChairCreate, setShowChairCreate] = useState(false);
  const [deptForm, setDeptForm] = useState(EMPTY_NAME_FORM);
  const [chairForm, setChairForm] = useState(EMPTY_NAME_FORM);
  const [editDeptTarget, setEditDeptTarget] = useState<FMDepartment | null>(null);
  const [editChairTarget, setEditChairTarget] = useState<FMChair | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [subjectsDeptTarget, setSubjectsDeptTarget] = useState<FMDepartment | null>(null);

  const createDeptMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.createDepartment({
        name: deptForm.name,
        shortName: deptForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "departments"] });
      setShowDeptCreate(false);
      setDeptForm(EMPTY_NAME_FORM);
    },
  });

  const createChairMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.createChair({
        departmentId: selectedDept!,
        name: chairForm.name,
        shortName: chairForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] });
      setShowChairCreate(false);
      setChairForm(EMPTY_NAME_FORM);
    },
  });

  const updateDeptMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.updateDepartment(editDeptTarget!.id, {
        name: deptForm.name,
        shortName: deptForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "departments"] });
      setEditDeptTarget(null);
      setDeptForm(EMPTY_NAME_FORM);
    },
  });

  const updateChairMutation = useMutation({
    mutationFn: () =>
      facultyManagerService.updateChair(editChairTarget!.id, {
        name: chairForm.name,
        shortName: chairForm.shortName || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] });
      setEditChairTarget(null);
      setChairForm(EMPTY_NAME_FORM);
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: (departmentId: number) => facultyManagerService.deleteDepartment(departmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "departments"] });
      if (pickedDept === deleteTarget?.item.id) {
        setSelectedDept(null);
        setSelectedChair(null);
      }
      setDeleteTarget(null);
    },
  });

  const deleteChairMutation = useMutation({
    mutationFn: (chairId: number) => facultyManagerService.deleteChair(chairId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "chairs", selectedDept] });
      if (selectedChair === deleteTarget?.item.id) {
        setSelectedChair(null);
      }
      setDeleteTarget(null);
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ chairId, assistantId, departmentId }: { chairId: number; assistantId: number; departmentId: number }) =>
      facultyManagerService.assignAssistantToChair(chairId, assistantId, departmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "assistants"] });
    },
  });

  const unassignMutation = useMutation({
    mutationFn: ({ chairId, assistantId }: { chairId: number; assistantId: number }) =>
      facultyManagerService.unassignAssistantFromChair(chairId, assistantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "assistants"] });
    },
  });

  const assignSubjectMutation = useMutation({
    mutationFn: ({ subjectId, departmentId }: { subjectId: number; departmentId: number | null }) =>
      facultyManagerService.assignSubjectDepartment(subjectId, departmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fm", "subjects"] });
      queryClient.invalidateQueries({ queryKey: ["faculty-analytics", "department-comparison"] });
    },
  });

  const handleSelectDepartment = (departmentId: number) => {
    setSelectedDept(departmentId);
    setSelectedChair(null);
  };

  const openEditDept = (department: FMDepartment) => {
    setEditDeptTarget(department);
    setDeptForm({ name: department.name, shortName: department.shortName ?? "" });
  };

  const openEditChair = (chair: FMChair) => {
    setEditChairTarget(chair);
    setChairForm({ name: chair.name, shortName: chair.shortName ?? "" });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === "dept") {
      deleteDeptMutation.mutate(deleteTarget.item.id);
      return;
    }

    deleteChairMutation.mutate(deleteTarget.item.id);
  };

  return {
    pickedDept,
    selectedDept,
    setSelectedDept,
    selectedChair,
    setSelectedChair,
    showDeptCreate,
    setShowDeptCreate,
    showChairCreate,
    setShowChairCreate,
    deptForm,
    setDeptForm,
    chairForm,
    setChairForm,
    editDeptTarget,
    setEditDeptTarget,
    editChairTarget,
    setEditChairTarget,
    deleteTarget,
    setDeleteTarget,
    createDeptMutation,
    createChairMutation,
    updateDeptMutation,
    updateChairMutation,
    deleteDeptMutation,
    deleteChairMutation,
    assignMutation,
    unassignMutation,
    subjectsDeptTarget,
    setSubjectsDeptTarget,
    assignSubjectMutation,
    handleSelectDepartment,
    handleDelete,
    openEditDept,
    openEditChair,
  };
}
