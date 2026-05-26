import { CheckCircle, RefreshCw } from "../../../../shared/components/icons";
import type { UpdateStatusIconProps } from "./types";

export function UpdateStatusIcon({ status, isSuccess }: UpdateStatusIconProps) {
  return (
    <div className="flex justify-center mb-5">
      <div
        className={`grid size-16 place-items-center border ${
          isSuccess
            ? "border-good/30 bg-good/10 text-good"
            : "border-border-hi bg-primary-300/8 text-primary-300"
        }`}
      >
        {isSuccess ? <CheckCircle size={28} /> : <RefreshCw size={28} className={status === "checking" ? "animate-spin" : ""} />}
      </div>
    </div>
  );
}
