import { useNamespace } from '../../../i18n/useNamespace';
import { Users } from "../icons";

interface Props {
  message?: string;
  className?: string;
}

export function NoStudentsState({ message, className = "py-8" }: Props) {
  const { t } = useNamespace('attendance');
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
        <Users size={18} className="text-gray-400" />
      </div>
      <p className="text-sm text-gray-500">{message ?? t("attendanceShared.noStudents")}</p>
    </div>
  );
}
