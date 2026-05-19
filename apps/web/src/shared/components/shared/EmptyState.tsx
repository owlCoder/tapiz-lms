import { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  message?: string;
  icon?: ReactNode;
}

export function EmptyState({ message, icon }: Props) {
  const { t } = useTranslation();
  return (
    <div className="text-center text-gray-400 py-12 card">
      {icon && <div className="mb-3 opacity-30 flex justify-center">{icon}</div>}
      <p className="text-sm">{message ?? t("common.noData")}</p>
    </div>
  );
}
