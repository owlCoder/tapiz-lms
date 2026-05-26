import { APP_VERSION, LATEST_FEATURES, RELEASE_DATE, RELEASE_NAME } from "./constants";

export function UpdateReleaseDetails() {
  return (
    <div className="mb-5 border border-border-hi bg-ink-300 px-3.5 py-3 text-left">
      <div className="flex items-start gap-2">
        <div className="w-0.75 self-stretch shrink-0 bg-good" />
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="font-display text-[13px] font-bold text-txt-1">Verzija {APP_VERSION}</span>
            <span className="kicker text-good">{RELEASE_NAME}</span>
          </div>
          <div className="kicker mb-2 text-txt-4">OBJAVLJENO: {RELEASE_DATE}</div>
          <div className="kicker mb-1.5 text-txt-4">ŠTA JE NOVO</div>
          <div className="flex flex-col gap-1">
            {LATEST_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.text} className="flex items-start gap-1.5">
                  <Icon size={12} className="mt-0.5 shrink-0 text-primary-300" />
                  <span className="font-mono text-[10px] leading-normal text-txt-2">{feature.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
