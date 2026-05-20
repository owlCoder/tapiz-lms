// Reusable column showing either present or absent students with pagination.
import { useTranslation } from "react-i18next";
import { UserCheck, UserMinus } from "../../../../../shared/components/icons";
import { NoStudentsState } from "../../../../../shared/components/shared/NoStudentsState";
import { AllPresentState } from "../../../../../shared/components/shared/AllPresentState";
import { PresentStudentItem } from "./PresentStudentItem";
import { AbsentStudentItem } from "./AbsentStudentItem";
import { BulkAddButton } from "./BulkAddButton";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import type { Student } from "../../../../../shared/models/Student";
import type { Attendance } from "../../../../../shared/models/Attendance";

interface AttendanceColumnProps {
  mode: "present" | "absent";
  students: Student[];
  totalCount: number;
  page: number;
  totalPages: number;
  loadingId: number | null;
  bulkLoading: boolean;
  getAttendance: (studentId: number) => Attendance | undefined;
  onAdd: (studentId: number) => void;
  onDelete: (attendance: Attendance) => void;
  onAddAll: () => void;
  onPageChange: (page: number) => void;
  gridCols?: string;
}

export function AttendanceColumn({
  mode,
  students,
  totalCount,
  page,
  totalPages,
  loadingId,
  bulkLoading,
  getAttendance,
  onAdd,
  onDelete,
  onAddAll,
  onPageChange,
  gridCols = "grid-cols-1",
}: AttendanceColumnProps) {
  const { t } = useTranslation("attendance");
  const isPresent = mode === "present";

  const emptyState = isPresent ? (
    <NoStudentsState message={t("panel.noPresent")} className="py-4" />
  ) : (
    <AllPresentState message={t("panel.allPresent")} className="py-4" />
  );

  return (
    <div className="space-y-3 bg-primary-50/3 rounded-xl border border-primary-200 px-3 py-2">
      {/* Column header */}
      <div className="flex items-center justify-between min-h-12 bg-gray-50 border-b border-primary-100 rounded-t-xl -mx-3 -mt-2 px-3 pt-2 pb-2">
        <h4 className="flex items-center gap-1.5 text-sm font-medium transition-all">
          {isPresent ? (
            <UserCheck size={16} className="text-green-600 mt-0.5" />
          ) : (
            <UserMinus size={16} className="text-red-600 mt-0.5" />
          )}
          {isPresent ? t("panel.presentHeader", { count: totalCount }) : t("panel.absentHeader", { count: totalCount })}
        </h4>
        {!isPresent && (
          <BulkAddButton
            count={students.length}
            onAddAll={onAddAll}
            isLoading={bulkLoading}
          />
        )}
      </div>

      {/* Student list */}
      {students.length === 0 ? emptyState : (
        <>
          <div className={`grid ${gridCols} gap-3`}>
            {students.map((student) => {
              if (isPresent) {
                const attendance = getAttendance(student.id);
                return (
                  <div key={student.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow transition-shadow">
                    <PresentStudentItem
                      student={student}
                      attendance={attendance}
                      onDelete={onDelete}
                      isLoading={loadingId === attendance?.id}
                    />
                  </div>
                );
              }
              return (
                <div key={student.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow transition-shadow">
                  <AbsentStudentItem
                    student={student}
                    onAdd={onAdd}
                    isLoading={loadingId === student.id}
                    disabled={bulkLoading}
                  />
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="py-3">
              <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
