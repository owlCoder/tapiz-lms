import { BaseModal } from "../../../shared/components/ui/modals/BaseModal";
import { BarChart } from "../../../shared/components/icons";
import { useStudentProgress } from "../hooks/useStudentProgress";
import { StudentProgressChart } from "./StudentProgressChart";

interface Props {
  subjectId: number;
  studentId: number;
  studentName: string;
  onClose: () => void;
}

export function StudentProgressModal({ subjectId, studentId, studentName, onClose }: Props) {
  const { data: entries = [], isLoading } = useStudentProgress(subjectId, studentId);

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      xShown
      icon={<BarChart size={14} />}
      title={`Napredak: ${studentName}`}
      subtitle="Ukupni bodovi po akademskim godinama"
      size="md"
    >
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <span className="w-5 h-5 rounded-full border-2 border-primary-300 border-t-transparent animate-spin" />
        </div>
      )}

      {!isLoading && entries.length < 2 && (
        <div className="py-10 text-center text-sm text-txt-4">
          Nema dovoljno podataka za prikaz grafa (potrebne su najmanje 2 tabele).
        </div>
      )}

      {!isLoading && entries.length >= 2 && (
        <div style={{ height: 280 }}>
          <StudentProgressChart entries={entries} />
        </div>
      )}

      {!isLoading && entries.length >= 2 && (
        <div className="mt-4 flex flex-col gap-1.5">
          {entries.map((e) => (
            <div key={e.sheetId} className="flex items-center justify-between text-xs text-txt-3 px-1">
              <span>{e.academicYear} — {e.sheetName}</span>
              <span className="font-mono font-semibold text-txt-1">
                {e.totalPoints}
                {e.maxPoints > 0 && <span className="text-txt-4"> / {e.maxPoints}</span>}
              </span>
            </div>
          ))}
        </div>
      )}
    </BaseModal>
  );
}
