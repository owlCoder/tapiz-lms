import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { authService } from "../../../services/authService";
import { useAuth } from "../hooks/useAuth";
import { Check, Layers, ChevronDown } from "../../../shared/components/icons";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import { Button } from "../../../shared/components/ui/forms/Button";

export const INSTITUTION_SETUP_KEY = "tapiz_institution_set";

interface Props {
  isAssistant: boolean;
  onDone: () => void;
}

function SelectWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-txt-4">
        <ChevronDown size={14} />
      </span>
    </div>
  );
}

const sS = "w-full appearance-none border border-border bg-ink-300 px-3 py-2.5 text-sm text-txt-1 font-mono outline-none transition focus:border-primary-300 focus:ring-1 focus:ring-primary-300/30";

export function InstitutionSetupDialog({ isAssistant, onDone }: Props) {
  const { t } = useTranslation("common");
  const { login, user } = useAuth();

  const [universities, setUniversities] = useState<{ id: number; name: string; shortName: string }[]>([]);
  const [faculties, setFaculties] = useState<{ id: number; name: string; shortName: string }[]>([]);
  const [univId, setUnivId] = useState("");
  const [facId, setFacId] = useState("");
  const [loadingFac, setLoadingFac] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    authService.getUniversities().then((r) => setUniversities(r.data)).catch(() => {});
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setFaculties([]);
    setFacId("");
    if (!univId) return;
    setLoadingFac(true);
    authService.getFacultiesByUniversity(Number(univId))
      .then((r) => setFaculties(r.data))
      .catch(() => setFaculties([]))
      .finally(() => setLoadingFac(false));
  }, [univId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleSave = async () => {
    if (!univId || !facId) { setError(t("institutionSetup.validationError")); return; }
    setSaving(true);
    setError("");
    try {
      const uId = Number(univId);
      const fId = Number(facId);
      if (isAssistant) {
        await authService.updateAssistantProfile({ universityId: uId, facultyId: fId });
      } else {
        await authService.updateStudentProfile({ universityId: uId, facultyId: fId });
      }
      localStorage.setItem(INSTITUTION_SETUP_KEY, "true");
      // Refresh token so JWT carries the new institutional context
      try {
        const r = await authService.refreshToken();
        if (r.data?.token && user) {
          login(r.data.token, user.role, user.firstName, user.lastName);
        }
      } catch { /* non-fatal — page will work, JWT updates on next login */ }
      onDone();
    } catch {
      setError(t("institutionSetup.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="w-full max-w-md bg-ink-200 border border-border"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-border flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-300/10 border border-primary-300/30 flex items-center justify-center text-primary-300 shrink-0">
            <Layers size={16} />
          </div>
          <div>
            <div className="font-mono text-[9px] tracking-[.18em] uppercase text-primary-300 mb-0.5">{t("institutionSetup.badge")}</div>
            <div className="font-display font-bold text-sm text-txt-1">{t("institutionSetup.title")}</div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="font-mono text-[11px] text-txt-3 leading-relaxed">
            {t("institutionSetup.description")}
          </p>

          <div className="space-y-3">
            <div>
              <label className="block font-mono text-[10px] tracking-widest uppercase text-txt-3 mb-1.5">{t("institutionSetup.universityLabel")}</label>
              <SelectWrap>
                <select className={sS} value={univId} onChange={(e) => setUnivId(e.target.value)}>
                  <option value="">{t("institutionSetup.universityPlaceholder")}</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
                  ))}
                </select>
              </SelectWrap>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-widest uppercase text-txt-3 mb-1.5">{t("institutionSetup.facultyLabel")}</label>
              <SelectWrap>
                <select
                  className={sS}
                  value={facId}
                  onChange={(e) => setFacId(e.target.value)}
                  disabled={!univId || loadingFac}
                >
                  <option value="">{t("institutionSetup.facultyPlaceholder")}</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
                  ))}
                </select>
              </SelectWrap>
              {loadingFac && <p className="mt-1 font-mono text-[10px] text-txt-4">{t("institutionSetup.loadingFaculties")}</p>}
            </div>
          </div>

          <FormError message={error} />
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-border flex items-center justify-between gap-3">
          <Button
            variant="primary"
            size="sm"
            icon={<Check size={13} />}
            onClick={handleSave}
            loading={saving}
            disabled={!univId || !facId}
          >
            {t("common.save")}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
