import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input, Key, Select, Switch } from "@tapizlabs/ui";
import type { ApiKeyScope, CreateApiKeyPayload } from "@tapizlabs/sdk/api-keys";
import { useFacultiesByUniversity, useUniversities } from "../../admin";
import { FormDialog } from "../../../shared/components/ui/FormDialog";
import { ALL_SCOPES } from "../scopes";

interface ApiKeyFormDialogProps {
  /** Set for a faculty manager, whose keys are always limited to their faculty. */
  ownFacultyId: number | null;
  saving: boolean;
  onSubmit: (payload: CreateApiKeyPayload) => void;
  onClose: () => void;
}

/** Name, scope of data and permissions of a new key. Mounted only while open. */
export function ApiKeyFormDialog({ ownFacultyId, saving, onSubmit, onClose }: ApiKeyFormDialogProps) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const [form, setForm] = useState<CreateApiKeyPayload>(() => (ownFacultyId ? { name: "", scopes: [], facultyId: ownFacultyId } : { name: "", scopes: [] }));
  const [universityId, setUniversityId] = useState<number | undefined>();
  const { data: universities = [], isLoading: universitiesLoading } = useUniversities(!ownFacultyId);
  const { data: faculties = [], isLoading: facultiesLoading } = useFacultiesByUniversity(universityId ?? null);

  const toggleScope = (scope: ApiKeyScope) =>
    setForm((f) => ({ ...f, scopes: f.scopes.includes(scope) ? f.scopes.filter((s) => s !== scope) : [...f.scopes, scope] }));

  return (
    <FormDialog
      title={t("apiKeys.createSection")}
      subtitle={t("apiKeys.createSectionSubtitle")}
      icon={<Key size={18} />}
      size="lg"
      saveLabel={t("apiKeys.actions.create")}
      cancelLabel={tc("common.cancel")}
      saving={saving}
      disabled={!form.name.trim() || form.scopes.length === 0 || (!ownFacultyId && !form.universityId && !form.facultyId)}
      onSubmit={() => onSubmit(form)}
      onClose={onClose}
    >
      <label className="block text-xs font-semibold text-txt-2">
        {t("apiKeys.form.name")}
        <Input className="mt-1.5" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={t("apiKeys.form.namePlaceholder")} />
      </label>
      {ownFacultyId ? null : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-txt-2">
            {t("dataQuality.universityLabel")}
            <Select
              className="mt-1.5 w-full"
              value={String(universityId ?? "")}
              disabled={universitiesLoading}
              onChange={(e) => {
                const next = e.target.value ? Number(e.target.value) : undefined;
                setUniversityId(next);
                setForm((f) => ({ ...f, universityId: next, facultyId: undefined }));
              }}
            >
              <option value="">{universitiesLoading ? t("dataQuality.loadingUniversities") : t("dataQuality.chooseUniversity")}</option>
              {universities.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-txt-2">
            {t("dataQuality.facultyLabel")}
            <Select
              className="mt-1.5 w-full"
              value={String(form.facultyId ?? "")}
              disabled={!universityId || facultiesLoading || faculties.length === 0}
              onChange={(e) => {
                const next = e.target.value ? Number(e.target.value) : undefined;
                setForm((f) => ({ ...f, facultyId: next, universityId: next ? undefined : universityId }));
              }}
            >
              <option value="">{!universityId ? t("dataQuality.chooseUniversityFirst") : facultiesLoading ? t("dataQuality.loadingFaculties") : faculties.length === 0 ? t("dataQuality.noFaculties") : t("dataQuality.allFaculties")}</option>
              {faculties.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
            </Select>
          </label>
        </div>
      )}
      <fieldset>
        <legend className="mb-1.5 text-xs font-semibold text-txt-2">{t("apiKeys.form.scopes")}</legend>
        <div className="divide-y divide-(--tapiz-card-border) rounded-xl border border-(--tapiz-card-border)">
          {ALL_SCOPES.map((scope) => (
            <div key={scope} className="px-3 py-2.5">
              <Switch
                checked={form.scopes.includes(scope)}
                onChange={() => toggleScope(scope)}
                label={<span className="font-mono text-xs font-semibold">{scope}</span>}
                description={t(`apiKeys.form.scopeDescriptions.${scope.replace(":", "_")}`)}
              />
            </div>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  );
}
