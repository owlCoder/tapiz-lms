import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle } from "@tapizlabs/ui";
import { GRADE_THRESHOLDS, SCALE_MAX, gradeFor, type GradeTotal } from "../models/gradePath";
import "./grade-path.css";

const format = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2));

/** Where the total stands on the grade scale, how far it can still go and what a chosen grade needs. */
export function GradePath({ total, brief = false }: { total: GradeTotal; brief?: boolean }) {
  // On a phone a brief path is the number and the bar; the rest waits behind the card's "details".
  const detail = brief ? "max-sm:hidden" : "";
  const { t } = useTranslation("subjects");
  const earned = Math.max(0, Math.min(total.earned, SCALE_MAX));
  const reached = gradeFor(total.earned);
  const best = total.open === null ? null : Math.min(SCALE_MAX, earned + total.open);
  const [target, setTarget] = useState<number>(Math.min(10, (reached ?? 5) + 1));
  const needed = GRADE_THRESHOLDS.find((entry) => entry.grade === target)!.points - total.earned;

  let advice: string;
  if (needed <= 0) advice = t("grades.path.reached", { grade: target });
  else if (total.open !== null && needed > total.open) advice = t("grades.path.outOfReach", { grade: target, points: format(needed) });
  else advice = t("grades.path.needed", { grade: target, points: format(needed) });

  return (
    <div className="grade-path">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="m-0">
          <span className="grade-path__figure">{format(total.earned)}</span>
          <span className="text-sm font-bold text-txt-1"> {t("grades.path.outOf", { max: SCALE_MAX })}</span>
          <span className="block text-sm text-txt-3">
            {reached ? t("grades.path.currentGrade", { grade: reached }) : t("grades.path.toPass", { points: format(GRADE_THRESHOLDS[0].points - total.earned) })}
            {total.open ? ` · ${t("grades.path.open", { points: format(total.open) })}` : ""}
          </span>
        </p>
        <fieldset className={`grade-path__targets ${detail}`}>
          <legend>{t("grades.path.target")}</legend>
          <div>
            {GRADE_THRESHOLDS.map(({ grade }) => (
              <label key={grade} className={grade === target ? "is-active" : ""}>
                <input type="radio" className="sr-only" name="target-grade" checked={grade === target} onChange={() => setTarget(grade)} />
                {grade === target && <CheckCircle size={14} aria-hidden />}
                {grade}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grade-path__track" aria-hidden="true">
        {best !== null && <span className="is-open" style={{ width: `${best}%` }} />}
        <span className="is-earned" style={{ width: `${earned}%` }} />
        {GRADE_THRESHOLDS.map(({ grade, points }) => (
          <i key={grade} style={{ left: `${points}%` }} />
        ))}
      </div>
      <div className={`grade-path__scale ${detail}`} aria-hidden="true">
        {GRADE_THRESHOLDS.map(({ grade, points }) => (
          <span key={grade} style={{ left: `${points}%` }}>
            <b>{grade}</b>
            {points}
          </span>
        ))}
      </div>

      <p className={`grade-path__advice ${detail}`} role="status">{advice}</p>
      <p className={`m-0 text-xs text-txt-3 ${detail}`}>{t("grades.path.disclaimer")}</p>
    </div>
  );
}
