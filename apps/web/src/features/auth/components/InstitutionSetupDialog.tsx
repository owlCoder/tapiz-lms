import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../hooks/useAuth";
import { Check, ChevronDown, Layers, Select } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";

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

const sS = "w-full appearance-none border border-border bg-ink-300 px-3 py-2.5 text-sm text-txt-1 outline-none transition focus:border-primary-300 focus:ring-1 focus:ring-primary-300/30";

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

  // Intentional dependent-state reset: changing university invalidates the selected faculty before loading new options.
  /* eslint-disable react-hooks/set-state-in-effect -- reset dependent faculty state on university change */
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
      } catch { /* non-fatal - page will work, JWT updates on next login */ }
      onDone();
    } catch {
      setError(t("institutionSetup.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidePanel
      isOpen
      onClose={() => { /* required setup - cannot be dismissed until completed */ }}
      title={t("institutionSetup.title")}
      subtitle={t("institutionSetup.badge")}
      icon={<Layers size={18} className="text-primary-300" />}
      closeLabel={t("common.save")}
      footer={
        <Button
          variant="primary"
          fullWidth
          icon={<Check size={14} />}
          onClick={handleSave}
          loading={saving}
          disabled={!univId || !facId}
        >
          {t("common.save")}
        </Button>
      }
    >
        <div className="space-y-4">
          <p className="text-xs text-txt-3 leading-relaxed">
            {t("institutionSetup.description")}
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-2xs font-semibold text-txt-3 mb-1.5">{t("institutionSetup.universityLabel")}</label>
              <SelectWrap>
                <Select className={sS} value={univId} onChange={(e) => setUnivId(e.target.value)}>
                  <option value="">{t("institutionSetup.universityPlaceholder")}</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
                  ))}
                </Select>
              </SelectWrap>
            </div>

            <div>
              <label className="block text-2xs font-semibold text-txt-3 mb-1.5">{t("institutionSetup.facultyLabel")}</label>
              <SelectWrap>
                <Select
                  className={sS}
                  value={facId}
                  onChange={(e) => setFacId(e.target.value)}
                  disabled={!univId || loadingFac}
                >
                  <option value="">{t("institutionSetup.facultyPlaceholder")}</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
                  ))}
                </Select>
              </SelectWrap>
              {loadingFac && <p className="mt-1 text-2xs text-txt-4">{t("institutionSetup.loadingFaculties")}</p>}
            </div>
          </div>

          <FormError message={error} />
        </div>
    </SidePanel>
  );
}
