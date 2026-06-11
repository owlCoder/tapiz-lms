import { useQuery } from "@tanstack/react-query";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Book } from "@tapizlabs/ui";
import { authService } from "@tapizlabs/sdk/auth";
import { type RegisterForm } from "../../../../utils/register";
import { SelectWrapper } from "./FieldWrapper";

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

  const inputCls = "w-full border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 appearance-none";

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("register.institution.university", "University")}</label>
        <SelectWrapper icon={<Book size={16} />}>
          <select
            className={`${inputCls} pl-10 pr-8`}
            value={form.universityId}
            onChange={(e) => {
              set("universityId", e.target.value);
              set("facultyId", "");
              set("studyProgramId", "");
              set("studyProgramShortName", "");
            }}
          >
            <option value="">{t("register.institution.selectUniversity", "— Select a university —")}</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("register.institution.faculty", "Faculty")}</label>
        <SelectWrapper icon={<Book size={16} />}>
          <select
            className={`${inputCls} pl-10 pr-8`}
            value={form.facultyId}
            onChange={(e) => {
              set("facultyId", e.target.value);
              set("studyProgramId", "");
              set("studyProgramShortName", "");
            }}
            disabled={!form.universityId || loadingFac}
          >
            <option value="">{t("register.institution.selectFaculty", "— Select a faculty —")}</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
        {loadingFac && <p className="mt-1 text-xs text-gray-400 font-mono">{t("register.institution.loading", "Loading...")}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("register.fields.major", "Study program")}</label>
        <SelectWrapper icon={<Book size={16} />}>
          <select
            className={`${inputCls} pl-10 pr-8`}
            value={form.studyProgramId}
            onChange={(e) => {
              const selected = studyPrograms.find((sp) => String(sp.id) === e.target.value);
              set("studyProgramId", e.target.value);
              set("studyProgramShortName", selected?.shortName ?? "");
            }}
            disabled={!form.facultyId || loadingSp}
          >
            <option value="">{t("register.institution.selectMajor", "— Select a study program —")}</option>
            {studyPrograms.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.shortName}{sp.name ? ` — ${sp.name}` : ""}
              </option>
            ))}
          </select>
        </SelectWrapper>
        {loadingSp && <p className="mt-1 text-xs text-gray-400 font-mono">{t("register.institution.loading", "Loading...")}</p>}
        {errorSp && (
          <p className="mt-1 text-xs text-red-500 font-mono">{t("register.institution.loadError", "Failed to load study programs. Please try again.")}</p>
        )}
        {form.facultyId && !loadingSp && !errorSp && studyPrograms.length === 0 && (
          <p className="mt-1 text-xs text-gray-400 font-mono">{t("register.institution.noPrograms", "No study programs available for this faculty.")}</p>
        )}
      </div>
    </div>
  );
}
