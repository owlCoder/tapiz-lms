import { SkeletonMaterialList } from "../../../shared/components/ui/skeleton/page-skeletons";
import {
  FolderSection,
  StudentMaterialsEmptyState,
  useStudentMaterialViewManager,
  type StudentMaterialViewProps,
} from "./student-material-view";
import { DownloadArchiveButton } from "./DownloadArchiveButton";

export function StudentMaterialView({ subjectId }: StudentMaterialViewProps) {
  const manager = useStudentMaterialViewManager({ subjectId });

  if (manager.isInitialLoading) return <SkeletonMaterialList count={4} />;
  if (manager.isEmpty) return <StudentMaterialsEmptyState />;

  return (
    <div
      className={`flex flex-col gap-3 transition-opacity duration-150 ${
        manager.isLoading ? "opacity-60" : "opacity-100"
      }`}
    >
      <div className="flex justify-end">
        <DownloadArchiveButton subjectId={subjectId} />
      </div>
      {manager.sortedFolders.map((folder) => (
        <FolderSection key={folder} folder={folder} materials={manager.grouped.get(folder) ?? []} />
      ))}
    </div>
  );
}
