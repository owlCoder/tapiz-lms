import { useNamespace } from '../../../i18n/useNamespace';
import { Info } from '../icons';
import { ReactNode } from "react";

interface Props {
  message?: string;
  icon?: ReactNode;
}

export function EmptyState({ message, icon }: Props) {
  const { t } = useNamespace('common');
  return (
    <div className="border border-border bg-ink-200 px-4 py-10 text-center">
      <div className="mb-2 flex justify-center text-txt-4">
        {icon ?? <Info size={22} />}
      </div>
      <p className="font-mono text-[11px] tracking-widest text-txt-4">
        {message ?? t("common.noData")}
      </p>
    </div>
  );
}
