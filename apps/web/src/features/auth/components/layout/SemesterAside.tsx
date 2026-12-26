import { Calendar, QrCode, Scale, Clock } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SemesterTrack, type WeekMark } from "../../../../shared/components/ui/SemesterTrack";
import { StativeMark } from "../../../../shared/components/ui/StativeMark";

const EXAMPLE_WEEKS = 15;
const EXAMPLE_NOW = 12;

/** What the product is about, next to the sign-in form: an example semester, not real data. */
export function SemesterAside() {
  const { t } = useNamespace("auth");
  const marks: WeekMark[] = [
    { week: 7, label: t("aside.marks.colloquium"), tone: "plan" },
    { week: 10, label: t("aside.marks.phase1"), tone: "plan" },
    { week: EXAMPLE_NOW, label: t("aside.marks.today"), tone: "now" },
    { week: 13, label: t("aside.marks.phase2"), tone: "plan" },
    { week: 15, label: t("aside.marks.exam"), tone: "exam" },
  ];

  return (
    <>
      <span className="auth-watermark" aria-hidden="true"><StativeMark size={340} /></span>
      <p className="auth-hero">{t("aside.title")}</p>
      <p className="auth-lede">{t("aside.lede")}</p>
      <div className="auth-demo">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">{t("aside.example")}</p>
          <span className="auth-chip-lime"><Clock size={13} />{t("aside.weekOf", { current: EXAMPLE_NOW, total: EXAMPLE_WEEKS })}</span>
        </div>
        <SemesterTrack weeks={EXAMPLE_WEEKS} current={EXAMPLE_NOW} marks={marks} label={t("aside.trackLabel", { current: EXAMPLE_NOW, total: EXAMPLE_WEEKS })} />
      </div>
      <ul className="auth-pills">
        <li><Calendar size={16} />{t("aside.schedule")}</li>
        <li><Scale size={16} />{t("aside.path")}</li>
        <li><QrCode size={16} />{t("aside.attendance")}</li>
      </ul>
    </>
  );
}
