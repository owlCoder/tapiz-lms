const INTEGRATIONS = [
  {
    accent: "#378ADD",
    label: "API",
    title: "REST API",
    body: "Potpuna API dokumentacija. Integriše se sa vašim ERP-om, studentskim portalom ili bilo kojim internim sistemom.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 6l-6 6 6 6M16 6l6 6-6 6" />
      </svg>
    ),
  },
  {
    accent: "#1D9E75",
    label: "EXPORT",
    title: "CSV & PDF Export",
    body: "Evidencija i bodovi u jednom kliku. Direktno u Excel, Google Sheets ili arhiviranje kao PDF izveštaj.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
      </svg>
    ),
  },
  {
    accent: "#534AB7",
    label: "WEBHOOKS",
    title: "Webhooks",
    body: "Primajte notifikacije u realnom vremenu. Prisustvo, nova registracija, bodovi — sve ide direktno na vaš endpoint.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81a3 3 0 0 0 0-6 3 3 0 0 0-3 3c0 .24.04.47.09.7L8.04 9.81A3 3 0 0 0 6 9a3 3 0 0 0 0 6 3 3 0 0 0 2.04-.81l7.12 4.15c-.05.21-.08.43-.08.66A2.92 2.92 0 1 0 18 16.08z" />
      </svg>
    ),
  },
  {
    accent: "#D4537E",
    label: "MOBILNA APP",
    title: "Mobilna aplikacija",
    body: "iOS i Android aplikacija za studente. QR skeniranje, pregled bodova i kalendar sesija — bez otvoreног pretraživača.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    accent: "#BA7517",
    label: "SSO / LDAP",
    title: "SSO / LDAP",
    body: "Integracija sa universitetskim Identity provajderom. Studenti se prijavljuju institucionalnim nalogom — bez novog passworda.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    accent: "#1D9E75",
    label: "EMAIL",
    title: "Email notifikacije",
    body: "Automatska obaveštenja o novim sesijama, bodovima i promenama u rasporedu — direktno na akademsku email adresu.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    ),
  },
];

export function IntegrationsSection() {
  return (
    <section style={{ background: "var(--color-ink-100)" }} className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-14">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#534AB7", background: "rgba(83,74,183,0.1)", border: "1px solid rgba(83,74,183,0.25)" }}
          >
            INTEGRACIJE
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            Uklapa se u vaš<br />postojeći sistem.
          </h2>
          <p className="text-sm mt-3 max-w-md mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Tapiz nije izolovano ostrvo — otvoren je za integraciju sa vašim portalom, ERP-om ili identity sistemom.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {INTEGRATIONS.map((item, i) => (
            <div
              key={i}
              className="group p-6 cursor-default transition-all duration-300 hover:-translate-y-1.5"
              style={{
                background: "var(--color-ink-200)",
                border: "1px solid var(--color-border)",
                transitionProperty: "transform, border-color, box-shadow",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = `${item.accent}50`;
                el.style.boxShadow = `0 20px 40px -12px ${item.accent}15`;
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "";
                el.style.boxShadow = "";
              }}
            >
              <div
                className="w-10 h-10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
                style={{ background: `${item.accent}20`, color: item.accent }}
              >
                {item.icon}
              </div>
              <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: item.accent }}>
                {item.label}
              </span>
              <h3 className="text-base font-bold mb-2 tracking-tight" style={{ color: "var(--color-txt-1)" }}>
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                {item.body}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
