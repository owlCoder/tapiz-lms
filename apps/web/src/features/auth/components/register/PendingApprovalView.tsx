import { Clock } from "@tapizlabs/ui";
import { Link } from "react-router-dom";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";

interface PendingApprovalViewProps {
  t: (key: string) => string;
}

export function PendingApprovalView({ t }: PendingApprovalViewProps) {
  return (
    <div className="min-h-screen bg-ink-100 flex items-center justify-center p-4">
      <div className="rounded-lg bg-ink-200 border border-border border-t-[3px] border-t-primary-300 p-[40px_32px] w-full max-w-100 text-center animate-scale-in">
        <div className="rounded-lg w-14 h-14 bg-ink-300 border border-border grid place-items-center mx-auto mb-5 text-primary-300">
          <Clock size={28} />
        </div>

        <div className="kicker text-primary-300 mb-2">{t("pendingApproval.kicker")}</div>
        <h2 className="font-editorial text-2xl mb-2 text-txt-1">
          {t("pendingApproval.title")}
        </h2>
        <p className="text-xs-plus text-txt-2 mb-6">{t("pendingApproval.message")}</p>

        <Link
          to="/login"
          className="inline-block text-xs text-primary-300 border-b border-primary-300 pb-px"
        >
          {t("pendingApproval.backToLogin")}
        </Link>
        <div className="mt-6 flex justify-center text-xs text-txt-2">
          <PoweredBy />
        </div>
      </div>
    </div>
  );
}

