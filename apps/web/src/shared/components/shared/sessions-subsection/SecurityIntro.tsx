import { Shield } from "@tapizlabs/ui";
import type { TranslationFn } from "./types";

type SecurityIntroProps = {
  t: TranslationFn;
};

export function SecurityIntro({ t }: SecurityIntroProps) {
  return (
    <>
      <div className="kicker text-primary-300">{t("shared.securityHeader")}</div>
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center border border-primary-300/20 bg-primary-300/10 text-primary-300">
          <Shield size={18} />
        </div>
        <p className="font-mono text-[10px] leading-relaxed text-txt-3">
          {t("shared.jwtDesc")}
        </p>
      </div>
    </>
  );
}
