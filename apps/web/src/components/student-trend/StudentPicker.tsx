import { User, CheckCircle } from "../icons";
import { Pagination } from "../shared/Pagination";
import type { Student } from "../../models/students/Student";

export interface StudentPickerProps {
  students: Student[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  selectedStudentId: number | null;
  onSelectStudent: (id: number) => void;
  loading: boolean;
}

export function StudentPicker({
  students,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  selectedStudentId,
  onSelectStudent,
  loading,
}: StudentPickerProps) {
  return (
    <div className="space-y-4">
      {loading ? (
        <div className="text-sm text-gray-400 p-4 text-center">Učitavanje studenata...</div>
      ) : (
        <>
          <div className="text-xs text-gray-400">
            Prikazano {students.length} od {totalItems} studenata
          </div>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-primary-50">
            {students.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectStudent(s.id)}
                className={`w-full text-left px-4 py-3 transition-all ${
                  selectedStudentId === s.id
                    ? "bg-primary-50 border-l-4 border-l-primary-600"
                    : "hover:bg-gray-50 border-l-4 border-l-transparent"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">
                      {s.lastName} {s.firstName}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500 font-mono">
                        {s.smer} {s.indexNumber}/{s.enrollmentYear}
                      </span>
                      <span className="text-[10px] text-gray-400 truncate max-w-37.5">{s.email}</span>
                    </div>
                  </div>
                  {selectedStudentId === s.id && (
                    <CheckCircle size={16} className="text-primary-600 shrink-0" />
                  )}
                </div>
              </button>
            ))}
            {students.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <User size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Nema studenata koji zadovoljavaju filtere</p>
              </div>
            )}
          </div>
          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={onPageChange}
              totalItems={totalItems}
              pageSize={pageSize}
            />
          )}
        </>
      )}
    </div>
  );
}
