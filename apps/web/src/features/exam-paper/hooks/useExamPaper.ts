import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examService, type CreateExamPaperPackagePayload } from "@tapizlabs/sdk/exams";

export const examPaperKeys = {
  packages: (subjectId: number) => ["exams", "paper-packages", subjectId] as const,
  package: (packageId: number) => ["exams", "paper-package", packageId] as const,
  blueprint: (packageId: number) => ["exams", "paper-blueprint", packageId] as const,
};

export function useExamPaperPackages(subjectId: number | null) {
  return useQuery({
    queryKey: examPaperKeys.packages(subjectId!),
    queryFn: () => examService.listPaperPackages(subjectId!).then((response) => response.data),
    enabled: subjectId !== null,
  });
}

export function useExamPaperPackage(packageId: number | null) {
  return useQuery({
    queryKey: examPaperKeys.package(packageId!),
    queryFn: () => examService.getPaperPackage(packageId!).then((response) => response.data),
    enabled: packageId !== null,
  });
}

export function useCreateExamPaperPackage(subjectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateExamPaperPackagePayload) => examService.createPaperPackage(subjectId, payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: examPaperKeys.packages(subjectId) });
      queryClient.setQueryData(examPaperKeys.package(response.data.id), response.data);
    },
  });
}

export function useFinalizeExamPaperPackage(subjectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (packageId: number) => examService.finalizePaperPackage(packageId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: examPaperKeys.packages(subjectId) });
      queryClient.setQueryData(examPaperKeys.package(response.data.id), response.data);
    },
  });
}
