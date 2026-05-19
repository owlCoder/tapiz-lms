import { useNamespace } from '../../../i18n/useNamespace';
import { ReactNode } from "react";

interface Props {
  message?: string;
  icon?: ReactNode;
}

export function EmptyState({ message, icon }: Props) {
  const { t } = useNamespace('common');
  return (
    <div className="text-center text-gray-400 py-12 card">
      {icon && <div className="mb-3 opacity-30 flex justify-center">{icon}</div>}
      <p className="text-sm">{message ?? t("common.noData")}</p>
    </div>
  );
}
