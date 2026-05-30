import { useEffect, useState } from "react";
import { Book } from "../../../../shared/components/icons";
import { authService } from "../../../../services/authService";
import { type RegisterForm } from "../../../../utils/register";
import { SelectWrapper } from "./FieldWrapper";

type University = { id: number; name: string; shortName: string };
type Faculty = { id: number; name: string; shortName: string };
type StudyProgram = { id: number; name: string; shortName: string; fullName: string | null; englishName: string | null };

export function Step1Institution({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const [universities, setUniversities] = useState<University[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [studyPrograms, setStudyPrograms] = useState<StudyProgram[]>([]);
  const [loadingFac, setLoadingFac] = useState(false);
  const [loadingSp, setLoadingSp] = useState(false);

  useEffect(() => {
    authService.getUniversities().then((r) => setUniversities(r.data)).catch(() => {});
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setFaculties([]);
    setStudyPrograms([]);
    if (!form.universityId) return;
    setLoadingFac(true);
    authService.getFacultiesByUniversity(Number(form.universityId))
      .then((r) => setFaculties(r.data))
      .catch(() => setFaculties([]))
      .finally(() => setLoadingFac(false));
  }, [form.universityId]);

  useEffect(() => {
    setStudyPrograms([]);
    if (!form.facultyId) return;
    setLoadingSp(true);
    authService.getStudyProgramsByFaculty(Number(form.facultyId))
      .then((r) => setStudyPrograms(r.data))
      .catch(() => setStudyPrograms([]))
      .finally(() => setLoadingSp(false));
  }, [form.facultyId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const inputCls = "w-full border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 appearance-none";

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Univerzitet</label>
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
            <option value="">— Izaberite univerzitet —</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Fakultet</label>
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
            <option value="">— Izaberite fakultet —</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
        {loadingFac && <p className="mt-1 text-xs text-gray-400 font-mono">Učitavanje...</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Smer</label>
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
            <option value="">— Izaberite smer —</option>
            {studyPrograms.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.shortName}{sp.name ? ` — ${sp.name}` : ""}
              </option>
            ))}
          </select>
        </SelectWrapper>
        {loadingSp && <p className="mt-1 text-xs text-gray-400 font-mono">Učitavanje...</p>}
        {form.facultyId && !loadingSp && studyPrograms.length === 0 && (
          <p className="mt-1 text-xs text-gray-400 font-mono">Nema dostupnih smerova za ovaj fakultet.</p>
        )}
      </div>
    </div>
  );
}
