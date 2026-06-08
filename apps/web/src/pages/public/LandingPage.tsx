import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BarChart,
  Book,
  Calendar,
  Check,
  CheckCircle,
  CheckSquare,
  ChevronDown,
  CreditCard,
  Database,
  ExternalLink,
  FileText,
  FormIcon,
  Globe,
  GraduationCap,
  HelpCircle,
  Layers,
  LockIcon,
  LogoMark,
  Mail,
  Menu,
  Moon,
  QrCode,
  Server,
  Shield,
  Sun,
  Table,
  UserCheck,
  Users,
  X,
} from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { useAuth } from "../../features/auth";
import { usePlanData } from "../../features/plan/models/planData";
import { useNamespace } from "../../i18n/useNamespace";
import { useTheme } from "../../shared/hooks/useTheme";

type Metric = { value: string; label: string; description?: string };
type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };
type FeatureCard = { label: string; title: string; body: string; icon: ReactNode; tone?: "accent" | "signal" | "plain" };
type ModuleCard = { icon: ReactNode; badge: string; title: string; description: string; points: string[]; href: string; cta: string };
type NavItem = { label: string; href: string; icon: ReactNode };

type AuthTarget = {
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

const COMPARISON_VALUES: Array<Array<"yes" | "partial" | "no" | "fast">> = [
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["yes", "partial", "no"],
  ["fast", "partial", "partial"],
];

function useAuthTarget(): AuthTarget {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  return {
    primaryHref: isAuthenticated ? dashboardHref : "/register",
    primaryLabel: isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount"),
    secondaryHref: isAuthenticated ? dashboardHref : "/login",
    secondaryLabel: isAuthenticated ? t("navbar.dashboard") : t("hero.haveAccount"),
  };
}

function isExternalLink(href: string) {
  return href.startsWith("http") || href.startsWith("mailto:");
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz LMS">
      <span className="lp-brand-mark" aria-hidden="true">
        <LogoMark size={compact ? 21 : 24} />
      </span>
      {!compact && <span className="lp-brand-name">Tapiz LMS</span>}
    </Link>
  );
}

function LandingButton({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "ghost"; className?: string }) {
  const content = (
    <>
      <span>{children}</span>
      <ArrowRight size={14} />
    </>
  );
  const classes = `lp-btn lp-btn-${variant} ${className}`.trim();

  if (href.startsWith("#") || isExternalLink(href)) {
    return <a href={href} className={classes}>{content}</a>;
  }

  return <Link to={href} className={classes}>{content}</Link>;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="lp-eyebrow">{children}</span>;
}

function SectionHeader({ eyebrow, title, description, align = "left" }: { eyebrow: string; title: string; description?: string; align?: "left" | "center" }) {
  return (
    <div className={`lp-section-head is-${align}`}>
      <Eyebrow>{eyebrow.replace(/^\/\/\s*/, "")}</Eyebrow>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function LandingHeader() {
  const { t } = useNamespace("landing");
  const { theme, setTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const [open, setOpen] = useState(false);
  const navItems: NavItem[] = [
    { label: t("navbar.product"), href: "#product", icon: <Layers size={16} /> },
    { label: t("features.kicker").replace(/^\/\/\s*/, ""), href: "#features", icon: <CheckSquare size={16} /> },
    { label: t("navbar.docs"), href: "#modules", icon: <Book size={16} /> },
    { label: t("navbar.pricing"), href: "#pricing", icon: <CreditCard size={16} /> },
    { label: t("navbar.faq"), href: "#faq", icon: <HelpCircle size={16} /> },
  ];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const handleThemeToggle = () => {
    const root = document.documentElement;
    root.classList.add("tapiz-theme-silent");
    setTheme(theme === "dark" ? "light" : "dark");
    window.setTimeout(() => root.classList.remove("tapiz-theme-silent"), 180);
  };

  return (
    <header className="lp-header">
      <div className="lp-container lp-nav-shell">
        <Brand />

        <nav className="lp-nav-links" aria-label="Landing navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="lp-nav-actions">
          <div className="lp-lang"><LanguageSwitcher variant="full" /></div>
          <button
            type="button"
            className={`lp-theme-toggle is-${theme}`}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={handleThemeToggle}
          >
            <span className="lp-theme-track" aria-hidden="true">
              <span className="lp-theme-thumb">
                <Sun size={13} className="lp-theme-sun" />
                <Moon size={13} className="lp-theme-moon" />
              </span>
            </span>
          </button>
          {!isAuthenticated && <Link to="/login" className="lp-login-link">{t("navbar.login")}</Link>}
          <LandingButton href={authTarget.primaryHref} className="lp-nav-primary">{authTarget.primaryLabel}</LandingButton>
          <button type="button" className="lp-mobile-menu" aria-label={t("navbar.menu")} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lp-mobile-drawer" role="dialog" aria-label={t("navbar.menu")}>
          <div className="lp-mobile-drawer-head">
            <Brand />
            <button type="button" className="lp-icon-button" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
          <nav aria-label="Mobile landing navigation">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="lp-mobile-drawer-actions">
            {!isAuthenticated && <LandingButton href="/login" variant="secondary">{t("navbar.login")}</LandingButton>}
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
          </div>
        </div>
      )}
    </header>
  );
}

function HeroSignalBoard() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Metric[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="lp-signal-board" aria-label="Tapiz live campus signal preview">
      <div className="lp-signal-shell">
        <div className="lp-signal-topline">
          <span>{t("hero.mockup.commandCenter")}</span>
          <b>{t("hero.mockup.live")}</b>
        </div>

        <div className="lp-signal-map" aria-hidden="true">
          <span className="lp-signal-ring is-one" />
          <span className="lp-signal-ring is-two" />
          <span className="lp-signal-ring is-three" />
          <div className="lp-signal-core">
            <QrCode size={38} />
            <strong>QR</strong>
            <small>30s</small>
          </div>
          <div className="lp-signal-node is-a"><UserCheck size={18} /><span>{stats[0]?.value ?? "92%"}</span></div>
          <div className="lp-signal-node is-b"><Table size={18} /><span>{stats[2]?.value ?? "1.284"}</span></div>
          <div className="lp-signal-node is-c"><Shield size={18} /><span>2FA</span></div>
          <div className="lp-signal-node is-d"><BarChart size={18} /><span>LIVE</span></div>
        </div>

        <div className="lp-signal-rail">
          {activities.slice(0, 3).map((activity, index) => (
            <div key={activity}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{activity}</p>
              <CheckCircle size={14} />
            </div>
          ))}
        </div>
      </div>

      <div className="lp-signal-sidecard is-left">
        <small>{t("hero.mockup.scanReady")}</small>
        <strong>{t("features.security.qr.title")}</strong>
      </div>
      <div className="lp-signal-sidecard is-right">
        <small>{t("features.assistants.analytics.label")}</small>
        <strong>{t("features.assistants.analytics.title")}</strong>
      </div>
    </div>
  );
}

function HeroSection() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const trustPoints = [t("hero.trustPoints.operations"), t("hero.trustPoints.security"), t("hero.trustPoints.rollout")];

  return (
    <section className="lp-hero">
      <div className="lp-hero-grid" aria-hidden="true" />
      <div className="lp-orb lp-orb-a" aria-hidden="true" />
      <div className="lp-orb lp-orb-b" aria-hidden="true" />

      <div className="lp-container lp-hero-layout">
        <div className="lp-hero-copy">
          <div className="lp-hero-badge"><span />{t("hero.badge")}</div>
          <Eyebrow>{t("hero.subtitle")}</Eyebrow>
          <h1>Campus koji sam vodi evidenciju.</h1>
          <p>{t("hero.description")}</p>
          <div className="lp-hero-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href="#product" variant="secondary">{t("navbar.sections.product")}</LandingButton>
          </div>
          <div className="lp-hero-stats">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
          <div className="lp-trust-strip">
            {trustPoints.map((point) => <span key={point}><Check size={13} />{point}</span>)}
          </div>
        </div>
        <HeroSignalBoard />
      </div>
    </section>
  );
}

function ProductSection() {
  const { t } = useNamespace("landing");
  const cards: FeatureCard[] = [
    { icon: <QrCode size={21} />, label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body"), tone: "accent" },
    { icon: <Table size={21} />, label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <BarChart size={21} />, label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body"), tone: "signal" },
    { icon: <Calendar size={21} />, label: t("features.assistants.calendar.label"), title: t("features.assistants.calendar.title"), body: t("features.assistants.calendar.body") },
    { icon: <Shield size={21} />, label: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
    { icon: <FileText size={21} />, label: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body") },
  ];

  return (
    <section id="product" className="lp-section lp-product-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <div className="lp-feature-grid">
          {cards.map((card, index) => (
            <article key={card.title} className={`lp-feature-card ${card.tone ? `is-${card.tone}` : ""}`}>
              <div className="lp-feature-icon">{card.icon}</div>
              <span className="lp-card-index">{String(index + 1).padStart(2, "0")}</span>
              <small>{card.label}</small>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkflowSection() {
  const { t } = useNamespace("landing");
  const steps = [
    { title: "Termin se otvara", body: "Asistent pokreće čas, bira predmet, grupu i tip aktivnosti." },
    { title: "QR signal kreće", body: "Kod je vezan za termin, vreme i korisnika, bez statičnih linkova." },
    { title: "Student potvrđuje prisustvo", body: "Skeniranje traje sekunde, a sistem odmah proverava validnost." },
    { title: "Bodovi se ažuriraju", body: "Bodovne tabele i formule ostaju usklađene sa nastavnim tokom." },
    { title: "Analitika prikazuje trend", body: "Predmet, grupa i pojedinačni student imaju jasnu sliku u realnom vremenu." },
    { title: "Audit čuva trag", body: "Svaka promena ostaje vidljiva za pouzdanu administraciju." },
  ];

  return (
    <section id="features" className="lp-section lp-workflow-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("bento.kicker")} title="Kako Tapiz radi u realnom nastavnom danu" description={t("bento.description")} align="center" />
        <div className="lp-workflow-matrix">
          {steps.map((step, index) => (
            <article key={step.title} className="lp-workflow-card">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AudienceSection() {
  const { t } = useNamespace("landing");
  const groups = [
    {
      label: t("features.tabs.assistants"),
      icon: <UserCheck size={19} />,
      title: t("features.assistants.headline"),
      description: t("features.assistants.description"),
      items: [t("features.assistants.qr.title"), t("features.assistants.scores.title"), t("features.assistants.analytics.title")],
    },
    {
      label: t("features.tabs.students"),
      icon: <Users size={19} />,
      title: t("features.students.headline"),
      description: t("features.students.description"),
      items: [t("features.students.qr.title"), t("features.students.results.title"), t("features.students.calendar.title")],
    },
    {
      label: t("features.tabs.security"),
      icon: <Shield size={19} />,
      title: t("features.security.headline"),
      description: t("features.security.description"),
      items: [t("features.security.twofa.title"), t("features.security.qr.title"), t("features.security.audit.title")],
    },
  ];

  return (
    <section className="lp-section lp-audience-section">
      <div className="lp-container">
        <div className="lp-audience-grid">
          {groups.map((group, index) => (
            <article key={group.label} className={`lp-audience-card is-${index}`}>
              <div className="lp-feature-icon">{group.icon}</div>
              <small>{group.label}</small>
              <h3>{group.title}</h3>
              <p>{group.description}</p>
              <ul>
                {group.items.map((item) => <li key={item}><Check size={14} />{item}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ModulesSection() {
  const { t } = useNamespace("landing");
  const modules: ModuleCard[] = [
    {
      icon: <FormIcon size={22} />,
      badge: t("modules.forms.badge"),
      title: t("modules.forms.title"),
      description: t("modules.forms.description"),
      points: t("modules.forms.points", { returnObjects: true }) as string[],
      href: "/assistant/forms",
      cta: t("modules.forms.cta"),
    },
    {
      icon: <Book size={22} />,
      badge: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      description: t("modules.docs.description"),
      points: t("modules.docs.points", { returnObjects: true }) as string[],
      href: "/assistant/documents",
      cta: t("modules.docs.cta"),
    },
  ];

  return (
    <section id="modules" className="lp-section lp-modules-section">
      <div className="lp-section-number" aria-hidden="true">02</div>
      <div className="lp-container">
        <SectionHeader eyebrow={t("modules.kicker")} title={t("modules.headline")} description={t("modules.description")} align="center" />
        <div className="lp-module-grid">
          {modules.map((module) => (
            <article key={module.badge} className="lp-module-card">
              <div>
                <div className="lp-feature-icon">{module.icon}</div>
                <Eyebrow>{module.badge}</Eyebrow>
                <h3>{module.title}</h3>
                <p>{module.description}</p>
                <ul>
                  {module.points.map((point) => <li key={point}><Check size={14} />{point}</li>)}
                </ul>
              </div>
              <LandingButton href={module.href} variant="secondary" className="lp-full-button">{module.cta}</LandingButton>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComparisonValue({ value }: { value: "yes" | "partial" | "no" | "fast" }) {
  const { t } = useNamespace("landing");
  const labels = {
    yes: `✓ ${t("whyTapiz.legend.yes")}`,
    partial: `~ ${t("whyTapiz.legend.partial")}`,
    no: `× ${t("whyTapiz.legend.no")}`,
    fast: "2 min",
  };
  return <span className={`lp-cmp-value is-${value}`}>{labels[value]}</span>;
}

function ComparisonSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");
  const columns = [t("whyTapiz.columns.tapiz"), t("whyTapiz.columns.old"), t("whyTapiz.columns.others")];
  const comparisonRows = rows.slice(0, 6);

  return (
    <section className="lp-section lp-comparison-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} align="center" />
        <div className="lp-comparison-table" role="table" aria-label={t("whyTapiz.headline")}>
          <div className="lp-cmp-head" role="row">
            <div role="columnheader">{t("whyTapiz.meta.capability")}</div>
            {columns.map((column, index) => <div key={column} className={index === 0 ? "is-tapiz" : ""} role="columnheader">{column}</div>)}
          </div>
          {comparisonRows.map((row, rowIndex) => (
            <div key={row.label} className="lp-cmp-row" role="row">
              <div className="lp-cmp-feature" role="cell">
                <strong>{row.label}</strong>
                <span>{row.note}</span>
              </div>
              {(COMPARISON_VALUES[rowIndex] ?? ["yes", "partial", "no"]).map((value, index) => (
                <div key={`${row.label}-${columns[index]}`} className={index === 0 ? "is-tapiz" : ""} role="cell">
                  <small>{columns[index]}</small>
                  <ComparisonValue value={value} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SecuritySection() {
  const { t } = useNamespace("landing");
  const items = [
    { icon: <Shield size={18} />, title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
    { icon: <QrCode size={18} />, title: t("features.security.qr.title"), body: t("features.security.qr.body") },
    { icon: <Database size={18} />, title: t("features.security.audit.title"), body: t("features.security.audit.body") },
    { icon: <Users size={18} />, title: t("features.security.privacy.title"), body: t("features.security.privacy.body") },
  ];

  return (
    <section className="lp-section lp-security-section">
      <div className="lp-container lp-security-grid">
        <article className="lp-security-hero">
          <Eyebrow>{t("features.security.active")}</Eyebrow>
          <h2>{t("features.security.headline")}</h2>
          <p>{t("features.security.description")}</p>
          <div className="lp-security-meta">
            <span><Globe size={16} />EU</span>
            <span><Server size={16} />TLS 1.3</span>
            <span><GraduationCap size={16} />{t("hero.trustPoints.rollout")}</span>
          </div>
        </article>
        <div className="lp-security-cards">
          {items.map((item) => (
            <article key={item.title} className="lp-security-card">
              <span>{item.icon}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function OperationsSection() {
  const cards = [
    { icon: <Calendar size={20} />, title: "Plan termina", body: "Predmeti, grupe i raspored su povezani pre nego što čas počne." },
    { icon: <QrCode size={20} />, title: "Prisutnost", body: "Rolling QR sprečava deljenje linkova i lažno evidentiranje." },
    { icon: <Table size={20} />, title: "Bodovanje", body: "Poeni, pragovi i formule ostaju u istom radnom prostoru." },
    { icon: <BarChart size={20} />, title: "Trendovi", body: "Asistent vidi odstupanja dok još može da reaguje." },
  ];

  return (
    <section className="lp-section lp-ops-section">
      <div className="lp-container lp-ops-layout">
        <SectionHeader eyebrow="Operativni sloj" title="Jedna tabla umesto pet nepovezanih alata" description="Tapiz uklanja ručni rad iz svakodnevnih nastavnih procesa: evidencija, bodovi, materijali i izveštaji rade kao jedan sistem." />
        <div className="lp-ops-grid">
          {cards.map((card) => (
            <article key={card.title} className="lp-ops-card">
              <span>{card.icon}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function DataFlowSection() {
  const nodes = ["Skeniranje", "Validacija", "Bodovi", "Analitika", "Izvoz"];

  return (
    <section className="lp-section lp-dataflow-section">
      <div className="lp-container">
        <SectionHeader eyebrow="Tok podataka" title="Od učionice do izveštaja bez ručnog prepisivanja" description="Svaki događaj ulazi u čist, proverljiv tok podataka koji može da se koristi za administraciju, nastavu i analitiku." align="center" />
        <div className="lp-dataflow-board">
          {nodes.map((node, index) => (
            <article key={node}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{node}</strong>
              {index < nodes.length - 1 && <i aria-hidden="true" />}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function RolesMatrixSection() {
  const roles = [
    { icon: <Shield size={20} />, role: "Admin", text: "Pode da prati instituciju, dozvole, bezbednost i opterećenje timova." },
    { icon: <UserCheck size={20} />, role: "Asistent", text: "Vidi svoje predmete, termine, studente, bodovne tabele i izvoz." },
    { icon: <GraduationCap size={20} />, role: "Student", text: "Ima jasan pregled prisustva, bodova, kvizova i materijala." },
  ];

  return (
    <section className="lp-section lp-roles-section">
      <div className="lp-container">
        <SectionHeader eyebrow="Uloge i dozvole" title="Svako vidi tačno ono što treba" description="Bez preširokih pristupa i bez skrivenih akcija — Tapiz odvaja odgovornosti po ulozi, predmetu i grupi." align="center" />
        <div className="lp-roles-grid">
          {roles.map((role) => (
            <article key={role.role}>
              <span>{role.icon}</span>
              <h3>{role.role}</h3>
              <p>{role.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function IntegrationsSection() {
  const integrations = [
    { icon: <Globe size={18} />, title: "SSO / SAML", body: "Prijava preko institucionalnog identiteta." },
    { icon: <FileText size={18} />, title: "PDF izveštaji", body: "Izvoz za arhivu, nastavu i administraciju." },
    { icon: <Database size={18} />, title: "CSV / Excel", body: "Podaci ostaju prenosivi i čitljivi." },
    { icon: <Server size={18} />, title: "API ready", body: "Spremno za povezivanje sa internim servisima." },
  ];

  return (
    <section className="lp-section lp-integrations-section">
      <div className="lp-container lp-integrations-layout">
        <div className="lp-integrations-panel">
          <span>API</span>
          <strong>Tapiz se uklapa u postojeći fakultetski ekosistem.</strong>
          <p>Ne moraš menjati sve odjednom — Tapiz može krenuti kao prisustvo i bodovanje, pa rasti ka punom LMS sloju.</p>
        </div>
        <div className="lp-integrations-list">
          {integrations.map((item) => (
            <article key={item.title}>
              <span>{item.icon}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function RolloutSection() {
  const phases = [
    { day: "01", title: "Pilot predmet", body: "Podesi se jedan predmet, grupa i tim asistenata." },
    { day: "07", title: "Prva analitika", body: "Pregled prisustva, bodova i problema u toku nastave." },
    { day: "14", title: "Širenje", body: "Dodaju se smerovi, dodatni predmeti i izvozi za administraciju." },
  ];

  return (
    <section className="lp-section lp-rollout-section">
      <div className="lp-container">
        <SectionHeader eyebrow="Uvođenje" title="Može da krene malo, ali je spremno za instituciju" description="Landing mora jasno da pokaže da Tapiz nije samo demo alat, već sistem koji može da raste kroz fakultetske timove." align="center" />
        <div className="lp-rollout-grid">
          {phases.map((phase) => (
            <article key={phase.day}>
              <span>DAN {phase.day}</span>
              <h3>{phase.title}</h3>
              <p>{phase.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function LiveWorkspaceSection() {
  const modes = [
    {
      label: "Admin",
      icon: <Shield size={18} />,
      title: "Kontrolni centar za celu instituciju",
      body: "Pregled kampusa, smerova, timova i rizičnih trendova bez traženja po tabelama.",
      stat: "12 smerova",
      signal: "Globalni audit aktivan",
      points: ["Dozvole po ulozi", "SLA i status servisa", "Izvoz za upravu"],
    },
    {
      label: "Asistent",
      icon: <UserCheck size={18} />,
      title: "Radni prostor za nastavni dan",
      body: "Termin, QR, bodovna tabela, materijali i studenti su u jednom fokusu.",
      stat: "234 studenta",
      signal: "3 termina uživo",
      points: ["Evidencija za sekunde", "Bodovi bez prepisivanja", "Student trend po predmetu"],
    },
    {
      label: "Student",
      icon: <GraduationCap size={18} />,
      title: "Jasan lični pregled napretka",
      body: "Student vidi samo svoje prisustvo, bodove, rokove i materijale — bez administrativnog šuma.",
      stat: "92% prisustvo",
      signal: "Sledeći termin 12:30",
      points: ["QR skeniranje", "Rezultati i pragovi", "Kalendar obaveza"],
    },
  ];
  const [active, setActive] = useState(1);
  const mode = modes[active];

  return (
    <section className="lp-section lp-live-section">
      <div className="lp-container lp-live-layout">
        <SectionHeader eyebrow="Interaktivni workspace" title="Jedan landing, tri potpuno različita pogleda" description="Klikni kroz uloge i vidi kako isti sistem menja fokus: admin kontroliše, asistent radi, student prati." />
        <div className="lp-live-board">
          <div className="lp-live-tabs" role="tablist" aria-label="Tapiz workspace preview">
            {modes.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
          <div className="lp-live-preview">
            <div className="lp-live-preview-head">
              <span>{mode.signal}</span>
              <b>LIVE</b>
            </div>
            <div className="lp-live-preview-main">
              <small>{mode.label} panel</small>
              <h3>{mode.title}</h3>
              <p>{mode.body}</p>
              <strong>{mode.stat}</strong>
            </div>
            <div className="lp-live-checks">
              {mode.points.map((point) => <span key={point}><Check size={14} />{point}</span>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AttendanceControlSection() {
  const sessions = [
    { name: "SI-21 · Vežbe", status: "U toku", present: "41/50", rate: 82, note: "QR otvoren još 18s" },
    { name: "IT-13 · Predavanje", status: "Čeka potvrdu", present: "63/71", rate: 89, note: "2 duplikata blokirana" },
    { name: "EL-04 · Lab", status: "Zatvoreno", present: "28/32", rate: 88, note: "PDF izveštaj spreman" },
  ];
  const [active, setActive] = useState(0);
  const session = sessions[active];

  return (
    <section className="lp-section lp-attendance-section">
      <div className="lp-container">
        <SectionHeader eyebrow="QR kontrola" title="Prisustvo koje se vidi dok se dešava" description="Sekcija simulira izbor aktivnog termina: menja procenat, status i akcije koje asistent ima u toku časa." align="center" />
        <div className="lp-attendance-grid">
          <div className="lp-attendance-list">
            {sessions.map((item, index) => (
              <button key={item.name} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.name}</span>
                <b>{item.status}</b>
              </button>
            ))}
          </div>
          <article className="lp-attendance-console">
            <div className="lp-console-qr"><QrCode size={54} /><span>ROLLING QR</span></div>
            <div className="lp-console-meter">
              <div><strong>{session.present}</strong><span>evidentirano</span></div>
              <div><strong>{session.rate}%</strong><span>prisustvo</span></div>
            </div>
            <div className="lp-progress-track"><i style={{ width: `${session.rate}%` }} /></div>
            <p>{session.note}</p>
            <div className="lp-console-actions">
              <span><Shield size={15} /> anti-proxy check</span>
              <span><Activity size={15} /> audit log</span>
              <span><FileText size={15} /> export</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function AnalyticsDrilldownSection() {
  const panels = [
    { label: "Prisustvo", value: "92%", title: "Pad u grupi SI-2", bars: [42, 58, 71, 64, 82, 76, 92], insight: "Sreda ima najveći rizik izostanaka." },
    { label: "Bodovi", value: "1.284", title: "Auto-formule ažurne", bars: [30, 44, 52, 68, 61, 77, 88], insight: "3 studenta su ispod praga za izlazak." },
    { label: "Kvizovi", value: "18", title: "Aktivni rokovi", bars: [20, 62, 48, 72, 86, 54, 91], insight: "Najviše pokušaja je završeno u poslednjih 12h." },
  ];
  const [active, setActive] = useState(0);
  const panel = panels[active];

  return (
    <section className="lp-section lp-analytics-lab-section">
      <div className="lp-container lp-analytics-layout">
        <div className="lp-analytics-copy">
          <SectionHeader eyebrow="Analytics lab" title="Dashboard koji ne izgleda kao tabela iz devedesetih" description="Klikom menjaš fokus analitike: prisustvo, bodovi ili kvizovi. Cilj je da landing odmah pokaže živ sistem, ne statičnu sliku." />
          <div className="lp-analytics-switcher">
            {panels.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>
        </div>
        <article className="lp-analytics-card">
          <div className="lp-analytics-card-head"><BarChart size={18} /><span>{panel.title}</span></div>
          <div className="lp-analytics-bars" aria-hidden="true">
            {panel.bars.map((height, index) => <i key={`${panel.label}-${index}`} style={{ height: `${height}%` }} />)}
          </div>
          <div className="lp-analytics-insight">
            <small>INSIGHT</small>
            <p>{panel.insight}</p>
          </div>
        </article>
      </div>
    </section>
  );
}

function AutomationRulesSection() {
  const rules = [
    { id: "qr", icon: <QrCode size={18} />, title: "Zatvori QR posle termina", body: "Sistem automatski prekida validaciju kada termin istekne." },
    { id: "risk", icon: <BarChart size={18} />, title: "Označi rizične studente", body: "Ako student padne ispod praga, pojavljuje se u dashboardu." },
    { id: "export", icon: <FileText size={18} />, title: "Pošalji nedeljni izvoz", body: "PDF/CSV odlazi administraciji bez ručnog klika." },
    { id: "audit", icon: <Database size={18} />, title: "Zaključaj audit trag", body: "Svaka izmena bodova ili prisustva dobija potpis i vreme." },
  ];
  const [enabled, setEnabled] = useState(["qr", "risk", "audit"]);
  const toggleRule = (id: string) => {
    setEnabled((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  return (
    <section className="lp-section lp-automation-section">
      <div className="lp-container">
        <SectionHeader eyebrow="Automatizacije" title="Interaktivna pravila za manje ručnog rada" description="Klikni pravila da vidiš kako landing može da demonstrira automatizaciju bez komplikovanog demoa." align="center" />
        <div className="lp-automation-grid">
          <article className="lp-automation-meter">
            <small>Aktivne automatizacije</small>
            <strong>{enabled.length}/{rules.length}</strong>
            <p>{enabled.length >= 3 ? "Sistem je spreman za produkcioni tok rada." : "Dodaj još pravila za potpun operativni sloj."}</p>
            <div className="lp-automation-stack">
              {rules.map((rule) => <span key={rule.id} className={enabled.includes(rule.id) ? "is-on" : ""} />)}
            </div>
          </article>
          <div className="lp-rule-list">
            {rules.map((rule) => (
              <button key={rule.id} type="button" className={enabled.includes(rule.id) ? "is-on" : ""} onClick={() => toggleRule(rule.id)}>
                <span>{rule.icon}</span>
                <div><strong>{rule.title}</strong><p>{rule.body}</p></div>
                <i>{enabled.includes(rule.id) ? "ON" : "OFF"}</i>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MigrationPlannerSection() {
  const phases = [
    { label: "Pilot", title: "Jedan predmet, jedan tim", body: "Kreće se od prisustva i bodova bez menjanja celog fakultetskog sistema.", checklist: ["Predmet", "Grupe", "Asistenti"] },
    { label: "Skaliranje", title: "Više smerova i pravila", body: "Dodaju se izvozi, uloge, audit i analitika po departmanu.", checklist: ["Dozvole", "Izveštaji", "Trendovi"] },
    { label: "Institucija", title: "Pun operativni sloj", body: "Tapiz postaje standardizovan workspace za nastavu i administraciju.", checklist: ["SSO", "SLA", "Integracije"] },
  ];
  const [active, setActive] = useState(0);
  const phase = phases[active];

  return (
    <section className="lp-section lp-migration-section">
      <div className="lp-container lp-migration-layout">
        <SectionHeader eyebrow="Plan uvođenja" title="Od pilot projekta do institucionalnog sistema" description="Ova sekcija je interaktivni rollout planer. Menja poruku i checklistu po fazi uvođenja." />
        <div className="lp-migration-panel">
          <div className="lp-migration-steps">
            {phases.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {item.label}
              </button>
            ))}
          </div>
          <article className="lp-migration-card">
            <small>Faza {String(active + 1).padStart(2, "0")}</small>
            <h3>{phase.title}</h3>
            <p>{phase.body}</p>
            <div>
              {phase.checklist.map((item) => <span key={item}><Check size={14} />{item}</span>)}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="pricing" className="lp-section lp-pricing-section">
      <div className="lp-section-number" aria-hidden="true">03</div>
      <div className="lp-container">
        <SectionHeader eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div className="lp-pricing-grid">
          {plans.map((plan) => (
            <article key={plan.type} className={`lp-price-card ${plan.highlighted ? "is-highlighted" : ""}`}>
              {plan.badge && <span className="lp-price-badge">{plan.badge}</span>}
              <small>{plan.name}</small>
              <h3>{plan.price}</h3>
              {plan.period && <p className="lp-price-period">{plan.period}</p>}
              <p>{plan.desc}</p>
              <ul>
                {plan.features.map((feature) => <li key={feature}><Check size={14} />{feature}</li>)}
              </ul>
              <LandingButton href={plan.ctaLink} variant={plan.highlighted ? "primary" : "secondary"} className="lp-full-button">{plan.cta}</LandingButton>
            </article>
          ))}
        </div>
        <p className="lp-pricing-note">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}

function FAQSection({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="lp-section lp-faq-section">
      <div className="lp-section-number" aria-hidden="true">04</div>
      <div className="lp-container lp-faq-layout">
        <SectionHeader eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="lp-faq-list">
          {items.map((item, index) => (
            <article key={item.question} className={openIndex === index ? "is-open" : ""}>
              <button type="button" onClick={() => setOpenIndex((current) => current === index ? -1 : index)}>
                <span>{item.question}</span>
                <ChevronDown size={15} />
              </button>
              <div>
                <p>{item.answer}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const variants = [
    {
      label: "Pilot start",
      icon: <QrCode size={18} />,
      title: "Pokreni Tapiz na jednom predmetu.",
      body: "Najbrži CTA za fakultete koji žele da testiraju prisustvo i bodovanje bez velikog procesa nabavke.",
      note: "Pilot može da krene sa jednim asistentom i jednom grupom.",
    },
    {
      label: "Enterprise demo",
      icon: <Shield size={18} />,
      title: "Prikaži Tapiz upravi kao ozbiljan sistem.",
      body: "Fokus je na bezbednosti, audit tragu, ulogama, SLA i jasnoj operativnoj vrednosti.",
      note: "Najbolje za prezentaciju dekanatu ili IT službi.",
    },
    {
      label: "Asistent flow",
      icon: <UserCheck size={18} />,
      title: "Smanji posao asistentima već ove nedelje.",
      body: "CTA naglašava realan radni dan: termini, QR, bodovi, materijali i izvoz u jednom toku.",
      note: "Direktno pogađa bol ručnog evidentiranja.",
    },
    {
      label: "Data room",
      icon: <Database size={18} />,
      title: "Pretvori nastavu u proverljive podatke.",
      body: "Najbolje za publiku kojoj su bitni izveštaji, Excel/PDF export, audit log i analitika po predmetu.",
      note: "Naglašava transparentnost i kontrolu.",
    },
    {
      label: "Scale mode",
      icon: <Server size={18} />,
      title: "Spremno za više smerova, timova i kampusa.",
      body: "CTA za institucije koje razmišljaju dugoročno: uloge, integracije, SSO i stabilan rollout.",
      note: "Pozicionira Tapiz kao framework za nastavu.",
    },
  ];
  const [active, setActive] = useState(0);
  const variant = variants[active];

  return (
    <section className="lp-cta-section lp-cta-variant-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("cta.kicker").replace(/^\/\/\s*/, "")} title="Izaberi CTA ugao za različitu publiku" description="Pet varijacija iste završne sekcije — klikom menjaš poruku, fokus i vizuelni ritam, bez diranja footera." align="center" />
        <div className="lp-cta-variant-grid">
          <div className="lp-cta-selector" role="tablist" aria-label="CTA varijacije">
            {variants.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{item.icon}</span>
                <b>{item.label}</b>
              </button>
            ))}
          </div>
          <article className="lp-cta-stage">
            <div className="lp-cta-stage-icon">{variant.icon}</div>
            <Eyebrow>{variant.label}</Eyebrow>
            <h2>{variant.title}</h2>
            <p>{variant.body}</p>
            <div className="lp-cta-actions">
              <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
              <LandingButton href={authTarget.secondaryHref} variant="secondary">{authTarget.secondaryLabel}</LandingButton>
            </div>
            <small>{variant.note}</small>
          </article>
        </div>
      </div>
    </section>
  );
}

function FooterLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  const content = (
    <>
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
      {!href.startsWith("#") && <ExternalLink size={12} aria-hidden="true" />}
    </>
  );

  if (href.startsWith("#") || isExternalLink(href)) return <a href={href}>{content}</a>;
  return <Link to={href}>{content}</Link>;
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = useMemo(() => new Date().getFullYear(), []);

  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer-grid">
        <div className="lp-footer-brand">
          <Brand />
          <p>{t("footer.tagline")}</p>
          <div className="lp-footer-socials" aria-label="Tapiz links">
            <FooterLink href="/status" icon={<Server size={14} />}>{t("footer.status")}</FooterLink>
          </div>
        </div>
        <nav aria-label="Footer product links">
          <strong>{t("footer.columns.product")}</strong>
          <FooterLink href="#product" icon={<Layers size={16} />}>{t("footer.links.features")}</FooterLink>
          <FooterLink href="#pricing" icon={<CreditCard size={16} />}>{t("footer.links.pricing")}</FooterLink>
          <FooterLink href="#faq" icon={<HelpCircle size={16} />}>{t("footer.links.faq")}</FooterLink>
        </nav>
        <nav aria-label="Footer access links">
          <strong>{t("footer.columns.access")}</strong>
          <FooterLink href="/login" icon={<LockIcon size={14} />}>{t("footer.links.login")}</FooterLink>
          <FooterLink href="/register" icon={<UserCheck size={14} />}>{t("footer.links.register")}</FooterLink>
          <FooterLink href="/forgot-password" icon={<Mail size={14} />}>{t("footer.links.forgotPassword")}</FooterLink>
        </nav>
        <nav aria-label="Footer system links">
          <strong>{t("footer.columns.system")}</strong>
          <FooterLink href="/changelog" icon={<Activity size={14} />}>{t("footer.links.changelog")}</FooterLink>
          <FooterLink href="/privacy-policy" icon={<Shield size={14} />}>{t("footer.privacy")}</FooterLink>
          <FooterLink href="/terms-of-service" icon={<FileText size={14} />}>{t("footer.terms")}</FooterLink>
        </nav>
      </div>
      <div className="lp-container lp-footer-bottom">
        <span>© {year} Tapiz LMS</span>
        <span>{t("footer.status")}</span>
      </div>
    </footer>
  );
}

function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`tapiz-back-to-top ${visible ? "is-visible" : ""}`}
    >
      <ArrowRight size={16} />
    </button>
  );
}

export default function LandingPage() {
  const { t } = useNamespace("landing");
  const faqItems = t("faq.items", { returnObjects: true }) as FAQItem[];
  const whyRows = t("whyTapiz.rows", { returnObjects: true }) as WhyRow[];

  return (
    <>
      <SEOHead description={t("hero.description")} canonical="/" />
      <main className="tapiz-enterprise-landing lp-page">
        <LandingHeader />
        <HeroSection />
        <ProductSection />
        <OperationsSection />
        <WorkflowSection />
        <DataFlowSection />
        <RolesMatrixSection />
        <IntegrationsSection />
        <RolloutSection />
        <AudienceSection />
        <ModulesSection />
        <ComparisonSection rows={whyRows} />
        <SecuritySection />
        <LiveWorkspaceSection />
        <AttendanceControlSection />
        <AnalyticsDrilldownSection />
        <AutomationRulesSection />
        <MigrationPlannerSection />
        <PricingSection />
        <FAQSection items={faqItems} />
        <CTASection />
        <LandingFooter />
        <BackToTopButton />
      </main>
    </>
  );
}
