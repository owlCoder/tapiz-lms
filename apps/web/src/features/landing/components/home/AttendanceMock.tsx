import { CheckCircle } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

/** Seven rows of a code pattern. It is a picture only and scans as nothing. */
const CODE = "1110111101010111101110001000111011110101011110111";

export function AttendanceMock() {
  const { t } = useNamespace("landing");

  return (
    <div className="home-mock home-mock--code" aria-hidden="true">
      <span className="home-code">
        {Array.from(CODE, (cell, index) => <i key={index} className={cell === "1" ? "is-on" : ""} />)}
      </span>
      <span>
        <strong>{t("home.features.attendance.session")}</strong>
        <small>
          <CheckCircle size={14} />
          {t("home.features.attendance.count")}
        </small>
      </span>
    </div>
  );
}
