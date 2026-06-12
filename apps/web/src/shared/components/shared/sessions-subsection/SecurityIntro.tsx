import { Shield } from "@tapizlabs/ui";
import type { TranslationFn } from "./types";

type SecurityIntroProps = {
  t: TranslationFn;
};

export function SecurityIntro({ t }: SecurityIntroProps) {
  return (
    <div className="border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center border border-primary-300 bg-(--color-icon-bg) text-primary-300">
          <Shield size={17} />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-[13px] font-bold text-txt-1">{t("shared.securityHeader")}</h3>
          <p className="mt-1 text-[13px] leading-6 text-txt-3">{t("shared.jwtDesc")}</p>
        </div>
      </div>
    </div>
  );
}
