// LogoMarquee.tsx – scrolling university names marquee

const ORGS = [
  "FTN Novi Sad", "PMF Beograd", "ETF Beograd", "FON Beograd",
  "Politehnika NS", "RAF Beograd", "FESB Split", "FERIT Osijek",
  "FIKT Novi Sad", "Ekonomski fak.", "Medicinski fak.", "Pravni fak.",
];

export function LogoMarquee() {
  return (
    <div style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }} className="py-5 overflow-hidden">
      <div className="text-[10px] text-center mb-4 tracking-widest font-bold uppercase"
        style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
        Korišćeno na univerzitetima širom regiona
      </div>
      <div
        className="flex gap-12 w-max"
        style={{ animation: "marquee 28s linear infinite" }}
      >
        {[...ORGS, ...ORGS].map((org, i) => (
          <span key={i} className="flex items-center gap-12 whitespace-nowrap">
            <span
              className="text-[12px] font-bold tracking-widest uppercase"
              style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)" }}
            >
              {org}
            </span>
            <span style={{ color: "var(--color-border-hi)", fontSize: 6 }}>◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
