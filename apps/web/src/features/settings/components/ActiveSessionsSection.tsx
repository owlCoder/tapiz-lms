import { Button, ConfirmDialog, EmptyState, FormError, Icons, Laptop, LogOut, RefreshCw, Smartphone, WarningTriangle } from "@tapizlabs/ui";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../auth";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useActiveSessions } from "../hooks/useActiveSessions";

export function ActiveSessionsSection() {
  const { t } = useNamespace("settings");
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { sessions, loading, error, retry, revoke, revokeOthers } = useActiveSessions();
  const [target, setTarget] = useState<string | "others" | null>(null);
  const [actionError, setActionError] = useState(false);
  const format = (value: string) => new Date(value).toLocaleString();
  const hasOtherCurrent = sessions.some((session) => session.isCurrent) && sessions.some((session) => !session.isCurrent);
  const confirm = async () => {
    if (!target) return;
    setActionError(false);
    try {
      const current = target !== "others" && sessions.find((session) => session.id === target)?.isCurrent;
      if (target === "others") await revokeOthers.mutateAsync(); else await revoke.mutateAsync(target);
      setTarget(null);
      if (current) { logout(); navigate("/login", { replace: true }); }
    } catch { setActionError(true); }
  };
  if (loading) return <PageLoadingState />;
  if (error) return <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert"><WarningTriangle size={18} className="text-warn" /><span className="flex-1 text-sm text-txt-2">{t("sessions.loadError")}</span><Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={() => void retry()}>{t("sessions.retry")}</Button></div>;
  if (sessions.length === 0) return <EmptyState glyph="schedule" icon={Icons.calendar} title={t("sessions.emptyTitle")} description={t("sessions.emptyDesc")} size="compact" />;
  return <div className="grid gap-3">
    {hasOtherCurrent ? <div className="flex justify-end"><Button size="sm" variant="primary" icon={<LogOut size={14} />} onClick={() => setTarget("others")}>{t("sessions.signOutOthers")}</Button></div> : null}
    {sessions.map((session) => <div key={session.id} className="flex items-center gap-3 rounded-xl border border-border-hi bg-ink-000/40 p-4">
      {session.clientName?.includes("Mobile") || session.clientName?.includes("Android") ? <Smartphone size={17} className="text-primary-300" /> : <Laptop size={17} className="text-primary-300" />}<div className="min-w-0 flex-1"><div className="text-sm font-semibold text-txt-1">{session.clientName ?? t("sessions.unknownClient")}{session.isCurrent ? <span className="ml-2 text-xs text-primary-300">{t("sessions.current")}</span> : null}</div><div className="mt-1 text-xs text-txt-2">{t("sessions.lastActive", { date: format(session.lastSeenAt) })}</div></div>
      <Button size="sm" variant="secondary" icon={<LogOut size={14} />} disabled={revoke.isPending} onClick={() => setTarget(session.id)}>{t("sessions.signOut")}</Button>
    </div>)}
    {actionError ? <FormError message={t("sessions.actionError")} /> : null}
    <ConfirmDialog open={target !== null} title={target === "others" ? t("sessions.signOutOthers") : t("sessions.signOut")} message={t("sessions.confirm")} confirmLabel={t("sessions.signOut")} cancelLabel={t("sessions.cancel")} danger icon={<LogOut size={16} />} onConfirm={confirm} onCancel={() => { setTarget(null); setActionError(false); }} />
  </div>;
}
