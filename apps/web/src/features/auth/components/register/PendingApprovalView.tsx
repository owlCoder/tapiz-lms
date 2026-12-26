import { Clock, ArrowLeft } from "@tapizlabs/ui";
import { Link } from "react-router-dom";
import { AuthLayout } from "../layout/AuthLayout";

interface PendingApprovalViewProps {
  t: (key: string) => string;
}

export function PendingApprovalView({ t }: PendingApprovalViewProps) {
  return (
    <AuthLayout>
      <div className="text-center animate-scale-in" role="status">
        <div className="auth-badge mx-auto mb-4">
          <Clock size={28} />
        </div>
        <p className="text-xs font-semibold text-txt-3">{t("pendingApproval.kicker")}</p>
        <h1 className="auth-title">{t("pendingApproval.title")}</h1>
        <p className="auth-subtitle mx-auto max-w-sm">{t("pendingApproval.message")}</p>
        <Link to="/login" className="auth-textlink mt-6">
          <ArrowLeft size={14} /> {t("pendingApproval.backToLogin")}
        </Link>
      </div>
    </AuthLayout>
  );
}
