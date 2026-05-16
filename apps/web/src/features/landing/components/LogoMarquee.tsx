// LogoMarquee.tsx – scrolling university names marquee

const ORGS = [
  "FTN Novi Sad", "PMF Beograd", "ETF Beograd", "FON Beograd",
  "Politehnika NS", "RAF Beograd", "FESB Split", "FERIT Osijek",
];

export function LogoMarquee() {
  return (
    <div style={{ background: "var(--color-ink-100)", borderTop: "1px solid var(--color-border)" }} className="py-5 overflow-hidden">
      <div className="text-[11px] text-center mb-4 tracking-widest font-semibold uppercase"
        style={{ color: "var(--color-txt-4)" }}>
        Korišćeno na vodećim tehničkim fakultetima
      </div>
      <div
        className="flex gap-16 w-max"
        style={{ animation: "marquee 22s linear infinite" }}
      >
        {[...ORGS, ...ORGS].map((org, i) => (
          <span
            key={i}
            className="text-[13px] font-bold tracking-wider whitespace-nowrap"
            style={{ color: "var(--color-txt-4)" }}
          >
            {org}
          </span>
        ))}
      </div>
    </div>
  );
}
