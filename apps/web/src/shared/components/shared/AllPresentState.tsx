import { useNamespace } from '../../../i18n/useNamespace';
import { CheckCircle } from "@tapizlabs/ui";

interface Props {
  message?: string;
  sub?: string;
  className?: string;
}

export function AllPresentState({ message, sub, className = "py-8" }: Props) {
  const { t } = useNamespace('attendance');
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-10 h-10 rounded-full flex items-center justify-center mb-2">
        <CheckCircle size={28} className="text-gray-500" />
      </div>
      <p className="text-sm text-gray-700">{message ?? t("shared.allPresent")}</p>
      {sub && <p className="text-sm text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
