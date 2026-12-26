import { useQuery } from "@tanstack/react-query";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Book, Faculty as FacultyIcon, FormError, Info, Select, University as UniversityIcon } from "@tapizlabs/ui";
import { authService } from "@tapizlabs/sdk/auth";
import { BRAND } from "../../../../config/brand";
import { type RegisterForm } from "../../../../utils/register";
import { AuthField } from "../layout/AuthField";

type University = { id: number; name: string; shortName: string };
type Faculty = { id: number; name: string; shortName: string };
type StudyProgram = { id: number; name: string; shortName: string; fullName: string | null; englishName: string | null };

export function Step1Institution({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const { t } = useNamespace("auth");
  const universityId = form.universityId ? Number(form.universityId) : null;
  const facultyId = form.facultyId ? Number(form.facultyId) : null;

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["register", "universities"],
    queryFn: () => authService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading: loadingFac } = useQuery<Faculty[]>({
    queryKey: ["register", "faculties", universityId],
    queryFn: () => authService.getFacultiesByUniversity(universityId!).then((r) => r.data),
    enabled: universityId !== null,
  });

  const { data: studyPrograms = [], isLoading: loadingSp, isError: errorSp } = useQuery<StudyProgram[]>({
    queryKey: ["register", "study-programs", facultyId],
    queryFn: () => authService.getStudyProgramsByFaculty(facultyId!).then((r) => r.data),
    enabled: facultyId !== null,
  });

  const loading = <p className="auth-hint">{t("register.institution.loading")}</p>;

  return (
    <div className="space-y-4 animate-fade-in-up">
      <AuthField id="register-university" label={t("register.institution.university")} icon={<UniversityIcon size={18} />}>
        <Select
          id="register-university"
          value={form.universityId}
          onChange={(e) => {
            set("universityId", e.target.value);
            set("facultyId", "");
            set("studyProgramId", "");
            set("studyProgramShortName", "");
          }}
        >
          <option value="">{t("register.institution.selectUniversity")}</option>
          {universities.map((u) => (
            <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
          ))}
        </Select>
      </AuthField>

      <AuthField id="register-faculty" label={t("register.institution.faculty")} icon={<FacultyIcon size={18} />} footer={loadingFac ? loading : null}>
        <Select
          id="register-faculty"
          value={form.facultyId}
          onChange={(e) => {
            set("facultyId", e.target.value);
            set("studyProgramId", "");
            set("studyProgramShortName", "");
          }}
          disabled={!form.universityId || loadingFac}
        >
          <option value="">{t("register.institution.selectFaculty")}</option>
          {faculties.map((f) => (
            <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
          ))}
        </Select>
      </AuthField>

      <AuthField
        id="register-program"
        label={t("register.fields.major")}
        icon={<Book size={18} />}
        footer={
          <>
            {loadingSp && loading}
            {errorSp && <FormError className="mt-1" message={t("register.institution.loadError")} />}
            {form.facultyId && !loadingSp && !errorSp && studyPrograms.length === 0 && (
              <p className="auth-hint">{t("register.institution.noPrograms")}</p>
            )}
          </>
        }
      >
        <Select
          id="register-program"
          value={form.studyProgramId}
          onChange={(e) => {
            const selected = studyPrograms.find((sp) => String(sp.id) === e.target.value);
            set("studyProgramId", e.target.value);
            set("studyProgramShortName", selected?.shortName ?? "");
          }}
          disabled={!form.facultyId || loadingSp}
        >
          <option value="">{t("register.institution.selectMajor")}</option>
          {studyPrograms.map((sp) => (
            <option key={sp.id} value={sp.id}>
              {sp.shortName}{sp.name ? ` - ${sp.name}` : ""}
            </option>
          ))}
        </Select>
      </AuthField>

      <p className="auth-note">
        <Info size={16} />
        <span>
          {t("register.institution.missing")}{" "}
          <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>
        </span>
      </p>
    </div>
  );
}
