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
    { label: t("navbar.features"), href: "#features", icon: <CheckSquare size={16} /> },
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
          <h1>{t("hero.headline")}</h1>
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
  const steps = t("workflow.steps", { returnObjects: true }) as Array<{ title: string; body: string }>;

  return (
    <section id="features" className="lp-section lp-workflow-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("workflow.eyebrow")} title={t("workflow.title")} description={t("workflow.description")} align="center" />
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
        <SectionHeader eyebrow={t("audience.eyebrow")} title={t("audience.title")} description={t("audience.description")} align="center" />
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
    yes: t("whyTapiz.legend.yes"),
    partial: t("whyTapiz.legend.partial"),
    no: t("whyTapiz.legend.no"),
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
  const { t } = useNamespace("landing");
  const cards = t("operations.cards", { returnObjects: true }) as Array<{ title: string; body: string }>;
  const icons = [<Calendar size={20} />, <QrCode size={20} />, <Table size={20} />, <BarChart size={20} />];

  return (
    <section className="lp-section lp-ops-section">
      <div className="lp-container lp-ops-layout">
        <SectionHeader eyebrow={t("operations.eyebrow")} title={t("operations.title")} description={t("operations.description")} />
        <div className="lp-ops-grid">
          {cards.map((card, index) => (
            <article key={card.title} className="lp-ops-card">
              <span>{icons[index]}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}



function IntegrationsSection() {
  const { t } = useNamespace("landing");
  const integrations = t("integrations.cards", { returnObjects: true }) as Array<{ title: string; body: string }>;
  const icons = [<Globe size={18} />, <FileText size={18} />, <Database size={18} />, <Server size={18} />, <Book size={18} />, <LockIcon size={18} />];

  return (
    <section className="lp-section lp-integrations-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("integrations.eyebrow")} title={t("integrations.title")} description={t("integrations.description")} align="center" />
        <div className="lp-integrations-layout">
          <div className="lp-integrations-panel">
            <span>{t("integrations.panel.badge")}</span>
            <strong>{t("integrations.panel.title")}</strong>
            <p>{t("integrations.panel.body")}</p>
            <div className="lp-integrations-actions">
              <LandingButton href="https://owlcoder.github.io/tapiz-docs/" variant="secondary">{t("integrations.apiDocsCta")}</LandingButton>
            </div>
          </div>
          <div className="lp-integrations-list">
            {integrations.map((item, index) => (
              <article key={item.title}>
                <span>{icons[index]}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}



function LiveWorkspaceSection() {
  const { t } = useNamespace("landing");
  const modes = t("workspace.modes", { returnObjects: true }) as Array<{
    label: string;
    title: string;
    body: string;
    stat: string;
    signal: string;
    points: string[];
  }>;
  const icons = [<Shield size={18} />, <UserCheck size={18} />, <GraduationCap size={18} />];
  const [active, setActive] = useState(1);
  const mode = modes[active] ?? modes[0];

  return (
    <section className="lp-section lp-live-section">
      <div className="lp-container lp-live-layout">
        <SectionHeader eyebrow={t("workspace.eyebrow")} title={t("workspace.title")} description={t("workspace.description")} />
        <div className="lp-live-board">
          <div className="lp-live-tabs" role="tablist" aria-label={t("workspace.ariaLabel")}>
            {modes.map((item, index) => (
              <button key={item.label} type="button" className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
                <span>{icons[index]}</span>
                {item.label}
              </button>
            ))}
          </div>
          <div className="lp-live-preview">
            <div className="lp-live-preview-head">
              <span>{mode.signal}</span>
              <b>{t("workspace.live")}</b>
            </div>
            <div className="lp-live-preview-main">
              <small>{t("workspace.panelLabel", { role: mode.label })}</small>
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
  const { t } = useNamespace("landing");
  const sessions = t("attendanceControl.sessions", { returnObjects: true }) as Array<{ name: string; status: string; present: string; rate: number; note: string }>;
  const [active, setActive] = useState(0);
  const session = sessions[active] ?? sessions[0];
  const actions = t("attendanceControl.actions", { returnObjects: true }) as string[];

  return (
    <section className="lp-section lp-attendance-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("attendanceControl.eyebrow")} title={t("attendanceControl.title")} description={t("attendanceControl.description")} align="center" />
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
            <div className="lp-console-qr"><QrCode size={54} /><span>{t("attendanceControl.qrLabel")}</span></div>
            <div className="lp-console-meter">
              <div><strong>{session.present}</strong><span>{t("attendanceControl.recordedLabel")}</span></div>
              <div><strong>{session.rate}%</strong><span>{t("attendanceControl.attendanceLabel")}</span></div>
            </div>
            <div className="lp-progress-track"><i style={{ width: `${session.rate}%` }} /></div>
            <p>{session.note}</p>
            <div className="lp-console-actions">
              <span><Shield size={15} /> {actions[0]}</span>
              <span><Activity size={15} /> {actions[1]}</span>
              <span><FileText size={15} /> {actions[2]}</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}



function AnalyticsDrilldownSection() {
  const { t } = useNamespace("landing");
  const panels = t("analyticsLab.panels", { returnObjects: true }) as Array<{ label: string; value: string; title: string; bars: number[]; insight: string }>;
  const [active, setActive] = useState(0);
  const panel = panels[active] ?? panels[0];

  return (
    <section className="lp-section lp-analytics-lab-section">
      <div className="lp-container lp-analytics-layout">
        <div className="lp-analytics-copy">
          <SectionHeader eyebrow={t("analyticsLab.eyebrow")} title={t("analyticsLab.title")} description={t("analyticsLab.description")} />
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
            <small>{t("analyticsLab.insightLabel")}</small>
            <p>{panel.insight}</p>
          </div>
        </article>
      </div>
    </section>
  );
}



function AutomationRulesSection() {
  const { t } = useNamespace("landing");
  const rules = t("automation.rules", { returnObjects: true }) as Array<{ id: string; title: string; body: string }>;
  const icons = [<QrCode size={18} />, <BarChart size={18} />, <FileText size={18} />, <Database size={18} />];
  const [enabled, setEnabled] = useState(["qr", "risk", "audit"]);
  const toggleRule = (id: string) => {
    setEnabled((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  return (
    <section className="lp-section lp-automation-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("automation.eyebrow")} title={t("automation.title")} description={t("automation.description")} align="center" />
        <div className="lp-automation-grid">
          <article className="lp-automation-meter">
            <small>{t("automation.activeLabel")}</small>
            <strong>{enabled.length}/{rules.length}</strong>
            <p>{enabled.length >= 3 ? t("automation.statusReady") : t("automation.statusPartial")}</p>
            <div className="lp-automation-stack">
              {rules.map((rule) => <span key={rule.id} className={enabled.includes(rule.id) ? "is-on" : ""} />)}
            </div>
          </article>
          <div className="lp-rule-list">
            {rules.map((rule, index) => (
              <button key={rule.id} type="button" className={enabled.includes(rule.id) ? "is-on" : ""} onClick={() => toggleRule(rule.id)}>
                <span>{icons[index]}</span>
                <div><strong>{rule.title}</strong><p>{rule.body}</p></div>
                <i>{enabled.includes(rule.id) ? t("automation.on") : t("automation.off")}</i>
              </button>
            ))}
          </div>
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
  const pillars = t("ctaScale.pillars", { returnObjects: true }) as string[];

  return (
    <section className="lp-cta-section lp-cta-scale-section">
      <div className="lp-container lp-cta-scale-grid">
        <div className="lp-cta-scale-rail" aria-hidden="true">
          {pillars.map((pillar, index) => (
            <span key={pillar} className={index === pillars.length - 1 ? "is-active" : ""}>
              <Server size={18} />
              {pillar}
            </span>
          ))}
        </div>
        <article className="lp-cta-stage lp-cta-scale-stage">
          <div className="lp-cta-stage-icon"><Server size={20} /></div>
          <Eyebrow>{t("ctaScale.eyebrow")}</Eyebrow>
          <h2>{t("ctaScale.title")}</h2>
          <p>{t("ctaScale.description")}</p>
          <div className="lp-cta-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href={authTarget.secondaryHref} variant="secondary">{authTarget.secondaryLabel}</LandingButton>
          </div>
          <div className="lp-cta-scale-points">
            {pillars.slice(1).map((pillar) => <span key={pillar}><Check size={14} />{pillar}</span>)}
          </div>
        </article>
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
        <IntegrationsSection />
        <AudienceSection />
        <ModulesSection />
        <ComparisonSection rows={whyRows} />
        <SecuritySection />
        <LiveWorkspaceSection />
        <AttendanceControlSection />
        <AnalyticsDrilldownSection />
        <AutomationRulesSection />
        <PricingSection />
        <FAQSection items={faqItems} />
        <CTASection />
        <LandingFooter />
        <BackToTopButton />
      </main>
    </>
  );
}
