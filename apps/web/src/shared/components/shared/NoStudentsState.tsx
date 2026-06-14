import { useNamespace } from '../../../i18n/useNamespace';
import { Users } from "@tapizlabs/ui";

interface Props {
  message?: string;
  className?: string;
}

export function NoStudentsState({ message, className = "py-8" }: Props) {
  const { t } = useNamespace('attendance');
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-10 h-10 rounded-full flex items-center justify-center mb-2">
        <Users size={28} className="text-txt-3" />
      </div>
      <p className="text-sm text-txt-2">{message ?? t("shared.noStudents")}</p>
    </div>
  );
}
