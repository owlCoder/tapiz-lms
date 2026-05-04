// LogoMarquee.tsx – scrolling university names marquee

const ORGS = [
  "FTN Novi Sad", "PMF Beograd", "ETF Beograd", "FON Beograd",
  "Politehnika NS", "RAF Beograd", "FESB Split", "FERIT Osijek",
];

export function LogoMarquee() {
  return (
    <div className="bg-white/[0.02] border-t border-white/[0.06] py-5 overflow-hidden">
      <div
        className="text-[11px] text-white/25 text-center mb-4 tracking-[0.1em] font-semibold uppercase"
      >
        Korišćeno na vodećim tehničkim fakultetima
      </div>
      <div
        className="flex gap-16 w-max"
        style={{ animation: "marquee 22s linear infinite" }}
      >
        {[...ORGS, ...ORGS].map((org, i) => (
          <span
            key={i}
            className="text-[13px] font-bold text-white/20 tracking-wider whitespace-nowrap"
          >
            {org}
          </span>
        ))}
      </div>
    </div>
  );
}
