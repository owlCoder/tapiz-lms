import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../hooks/useAuth";
import { BaseModal, Button, Check, FormError, Layers, Select } from "@tapizlabs/ui";

const INSTITUTION_SETUP_KEY = "tapiz_institution_set";

interface Props {
  isAssistant: boolean;
  onDone: () => void;
}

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
    <BaseModal
      isOpen
      onClose={() => { /* required setup - cannot be dismissed until completed */ }}
      title={t("institutionSetup.title")}
      subtitle={t("institutionSetup.badge")}
      icon={<Layers size={18} />}
      footer={
        <Button variant="primary" icon={<Check size={14} />} onClick={handleSave} loading={saving} disabled={!univId || !facId}>
          {t("common.save")}
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-txt-2">{t("institutionSetup.description")}</p>

        <label className="block text-xs font-semibold text-txt-2">
          {t("institutionSetup.universityLabel")}
          <Select className="mt-1.5 w-full" value={univId} onChange={(e) => setUnivId(e.target.value)}>
            <option value="">{t("institutionSetup.universityPlaceholder")}</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
            ))}
          </Select>
        </label>

        <div>
          <label className="block text-xs font-semibold text-txt-2">
            {t("institutionSetup.facultyLabel")}
            <Select className="mt-1.5 w-full" value={facId} onChange={(e) => setFacId(e.target.value)} disabled={!univId || loadingFac}>
              <option value="">{t("institutionSetup.facultyPlaceholder")}</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
              ))}
            </Select>
          </label>
          {loadingFac && <p className="mt-1 text-xs text-txt-3">{t("institutionSetup.loadingFaculties")}</p>}
        </div>

        <FormError message={error} />
      </div>
    </BaseModal>
  );
}
