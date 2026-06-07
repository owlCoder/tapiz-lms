import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { usePlanData } from "../../features/plan/models/planData";

type Metric = { value: string; label: string };
type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };
type FeatureCard = { eyebrow: string; title: string; body: string; icon: ReactNode };
type FeatureTab = "assistants" | "students" | "security";

const FEATURE_TABS: FeatureTab[] = ["assistants", "students", "security"];

function routeTo(path: string) {
  window.location.href = path;
}

function Icon({ name, size = 18 }: { name: "qr" | "chart" | "shield" | "docs" | "users" | "sun" | "moon" | "menu" | "arrow" | "check" | "spark" | "clock"; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "qr":
      return <svg {...common}><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" /><path d="M14 14h2v2h-2zM18 14h2v6h-4v-2M14 18h2M10 12h4" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 19V5" /><path d="M4 19h16" /><path d="M8 16V9" /><path d="M12 16V6" /><path d="M16 16v-4" /></svg>;
    case "shield":
      return <svg {...common}><path d="M12 3 5 6v5c0 4.6 2.9 8.4 7 10 4.1-1.6 7-5.4 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-5" /></svg>;
    case "docs":
      return <svg {...common}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5" /><path d="M9.5 13h5M9.5 17h7" /></svg>;
    case "users":
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9.5" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "sun":
      return <svg {...common}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
    case "moon":
      return <svg {...common}><path d="M20.2 14.1A7.4 7.4 0 0 1 9.9 3.8 8.7 8.7 0 1 0 20.2 14Z" /></svg>;
    case "menu":
      return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "arrow":
      return <svg {...common}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "spark":
      return <svg {...common}><path d="M12 2v6M12 16v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M2 12h6M16 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></svg>;
  }

  return null;
}

function ShellButton({ children, href, variant = "primary", icon }: { children: ReactNode; href: string; variant?: "primary" | "secondary" | "ghost"; icon?: ReactNode }) {
  const content = <>{children}{icon}</>;

  if (href.startsWith("#")) {
    return <a className={`neo-btn neo-btn-${variant}`} href={href}>{content}</a>;
  }

  return <button type="button" className={`neo-btn neo-btn-${variant}`} onClick={() => routeTo(href)}>{content}</button>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className={`neo-brand ${compact ? "is-compact" : ""}`} aria-label="Tapiz LMS">
      <img src="/icon.svg" alt="" />
      {!compact && <span>Tapiz LMS</span>}
    </Link>
  );
}

function SectionTitle({ kicker, title, description, center = false }: { kicker: string; title: string; description: string; center?: boolean }) {
  return (
    <div className={`neo-section-title ${center ? "is-centered" : ""}`}>
      <span>{kicker}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function LandingHeader() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("navbar.dashboard") : t("navbar.register");
  const navItems = [
    { label: t("navbar.product"), href: "#product" },
    { label: t("features.kicker").replace("// ", ""), href: "#features" },
    { label: t("navbar.docs"), href: "#modules" },
    { label: t("navbar.pricing"), href: "#pricing" },
    { label: t("navbar.faq"), href: "#faq" },
  ];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header className="neo-header">
      <div className="neo-header-shell">
        <Brand />
        <nav className="neo-nav" aria-label="Landing navigation">
          {navItems.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <div className="neo-header-actions">
          <div className="neo-language"><LanguageSwitcher variant="full" /></div>
          <button
            type="button"
            className="neo-icon-btn"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
          {!isAuthenticated && <button type="button" className="neo-login-link" onClick={() => routeTo("/login")}>{t("navbar.login")}</button>}
          <button type="button" className="neo-account-btn" onClick={() => routeTo(primaryHref)}>{primaryLabel}</button>
          <button type="button" className="neo-menu-btn" aria-label={t("navbar.menu")} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            <Icon name="menu" />
          </button>
        </div>
      </div>

      {open && (
        <div className="neo-mobile-panel">
          <Brand compact />
          <nav aria-label="Mobile landing navigation">
            {navItems.map((item) => <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}
          </nav>
          <div className="neo-mobile-actions">
            {!isAuthenticated && <ShellButton href="/login" variant="secondary">{t("navbar.login")}</ShellButton>}
            <ShellButton href={primaryHref}>{primaryLabel}<Icon name="arrow" /></ShellButton>
          </div>
        </div>
      )}
    </header>
  );
}

function HeroStage() {
  const { t } = useNamespace("landing");
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const chips = [t("hero.chips.qr"), t("hero.chips.scoresheets"), t("hero.chips.security"), t("hero.chips.analytics")];

  return (
    <div className="neo-hero-stage" aria-label="Tapiz interface preview">
      <div className="neo-stage-topline">
        <Brand compact />
        <div className="neo-stage-nav" aria-hidden="true">
          <span>{t("navbar.product")}</span>
          <span>{t("navbar.pricing")}</span>
          <span>{t("navbar.faq")}</span>
        </div>
        <span className="neo-stage-account">{t("navbar.register")}</span>
      </div>

      <div className="neo-stage-glow" aria-hidden="true" />
      <div className="neo-orbit one" aria-hidden="true" />
      <div className="neo-orbit two" aria-hidden="true" />
      <div className="neo-node node-a"><Icon name="qr" size={15} /><span>{t("features.assistants.qr.label")}</span></div>
      <div className="neo-node node-b"><Icon name="shield" size={15} /><span>{t("features.security.qr.label")}</span></div>
      <div className="neo-node node-c"><Icon name="chart" size={15} /><span>{t("features.assistants.analytics.label")}</span></div>

      <div className="neo-hero-center">
        <span className="neo-hero-pill"><Icon name="spark" size={13} /> {t("hero.badge")}</span>
        <h1>{t("hero.headline")}</h1>
        <p>{t("hero.description")}</p>
      </div>

      <div className="neo-stage-actions" aria-hidden="true">
        {chips.map((chip, index) => <span key={chip} className={index === 2 ? "is-active" : ""}>{chip}</span>)}
      </div>

      <div className="neo-stage-metrics">
        {metrics.map((metric) => (
          <article key={metric.label}>
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </article>
        ))}
      </div>
    </div>
  );
}

function InsightsPanel() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Metric[];
  const days = t("hero.mockup.days", { returnObjects: true }) as string[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <aside className="neo-insights-card" aria-label="Tapiz insights preview">
      <div className="neo-insights-head">
        <span>{t("hero.mockup.live")}</span>
        <h2>{t("features.assistants.analytics.title")}</h2>
        <p>{t("features.assistants.analytics.body")}</p>
      </div>

      <div className="neo-insights-grid">
        <article className="neo-signal-card is-large">
          <div>
            <strong>{stats[0]?.value ?? "92%"}</strong>
            <span>{stats[0]?.label ?? t("hero.mockup.attendanceTrend")}</span>
          </div>
          <div className="neo-map" aria-hidden="true">
            <i /><i /><i />
          </div>
          <p>{t("bento.analytics.description")}</p>
        </article>

        <article className="neo-signal-card neo-bars-card">
          <span>{t("hero.mockup.attendanceTrend")}</span>
          <div className="neo-mini-bars" aria-hidden="true">
            {days.slice(0, 7).map((day, index) => (
              <i key={`${day}-${index}`} style={{ "--bar": `${42 + index * 7 + (index % 2) * 10}%` } as CSSProperties}><span>{day}</span></i>
            ))}
          </div>
        </article>

        <article className="neo-signal-card neo-small-stat">
          <span>{stats[1]?.label ?? "Students"}</span>
          <strong>{stats[1]?.value ?? "234"}</strong>
          <small>{t("features.assistants.status.present")}</small>
        </article>

        <article className="neo-signal-card neo-small-stat alt">
          <span>{stats[2]?.label ?? "Sessions"}</span>
          <strong>{stats[2]?.value ?? "18"}</strong>
          <small>{t("features.assistants.status.waiting")}</small>
        </article>

        <article className="neo-signal-card is-wide">
          <span>{t("hero.mockup.activity")}</span>
          {activities.slice(0, 3).map((activity) => <p key={activity}>{activity}</p>)}
        </article>
      </div>
    </aside>
  );
}

function HeroSection() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");
  const trustPoints = [t("hero.trustPoints.operations"), t("hero.trustPoints.security"), t("hero.trustPoints.rollout")];

  return (
    <section className="neo-hero">
      <div className="neo-container neo-hero-layout">
        <div className="neo-hero-copy">
          <span className="neo-kicker">{t("hero.subtitle")}</span>
          <h1>{t("hero.headline")}</h1>
          <p>{t("hero.description")}</p>
          <div className="neo-hero-actions">
            <ShellButton href={primaryHref}>{primaryLabel}<Icon name="arrow" /></ShellButton>
            {!isAuthenticated && <ShellButton href="/login" variant="secondary">{t("hero.haveAccount")}</ShellButton>}
          </div>
          <div className="neo-trust-strip">
            {trustPoints.map((point) => <span key={point}><Icon name="check" size={14} /> {point}</span>)}
          </div>
        </div>

        <div className="neo-showcase-collage">
          <HeroStage />
          <InsightsPanel />
        </div>
      </div>
    </section>
  );
}

function ProductSection() {
  const { t } = useNamespace("landing");
  const cards: FeatureCard[] = [
    { icon: <Icon name="qr" />, eyebrow: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
    { icon: <Icon name="docs" />, eyebrow: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <Icon name="chart" />, eyebrow: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
    { icon: <Icon name="shield" />, eyebrow: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
  ];

  return (
    <section id="product" className="neo-section">
      <div className="neo-container">
        <SectionTitle kicker={t("features.kicker")} title={t("features.headline")} description={t("features.description")} center />
        <div className="neo-product-grid">
          {cards.map((card, index) => (
            <article key={card.title} className={`neo-product-card ${index === 0 ? "is-featured" : ""}`}>
              <div className="neo-card-icon">{card.icon}</div>
              <span>{card.eyebrow}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureTabsSection() {
  const { t } = useNamespace("landing");
  const [active, setActive] = useState<FeatureTab>("assistants");
  const titleMap: Record<FeatureTab, string> = {
    assistants: t("features.assistants.headline"),
    students: t("features.students.headline"),
    security: t("features.security.headline"),
  };
  const descMap: Record<FeatureTab, string> = {
    assistants: t("features.assistants.description"),
    students: t("features.students.description"),
    security: t("features.security.description"),
  };
  const activeCards: Record<FeatureTab, FeatureCard[]> = {
    assistants: [
      { icon: <Icon name="qr" />, eyebrow: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
      { icon: <Icon name="docs" />, eyebrow: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
      { icon: <Icon name="clock" />, eyebrow: t("features.assistants.calendar.label"), title: t("features.assistants.calendar.title"), body: t("features.assistants.calendar.body") },
    ],
    students: [
      { icon: <Icon name="qr" />, eyebrow: t("features.students.qr.label"), title: t("features.students.qr.title"), body: t("features.students.qr.body") },
      { icon: <Icon name="chart" />, eyebrow: t("features.students.results.label"), title: t("features.students.results.title"), body: t("features.students.results.body") },
      { icon: <Icon name="clock" />, eyebrow: t("features.students.calendar.label"), title: t("features.students.calendar.title"), body: t("features.students.calendar.body") },
    ],
    security: [
      { icon: <Icon name="shield" />, eyebrow: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
      { icon: <Icon name="qr" />, eyebrow: t("features.security.qr.label"), title: t("features.security.qr.title"), body: t("features.security.qr.body") },
      { icon: <Icon name="docs" />, eyebrow: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body") },
    ],
  };

  return (
    <section id="features" className="neo-section neo-tabs-section">
      <div className="neo-container neo-tabs-layout">
        <div>
          <SectionTitle kicker={t("bento.kicker")} title={t("bento.headline")} description={t("bento.description")} />
          <div className="neo-tab-list" role="tablist" aria-label="Tapiz feature views">
            {FEATURE_TABS.map((tab) => (
              <button key={tab} type="button" role="tab" aria-selected={active === tab} className={active === tab ? "is-active" : ""} onClick={() => setActive(tab)}>
                {t(`features.tabs.${tab}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="neo-tab-preview">
          <div className="neo-tab-preview-head">
            <span>{t(`features.tabs.${active}`)}</span>
            <h3>{titleMap[active]}</h3>
            <p>{descMap[active]}</p>
          </div>
          <div className="neo-tab-cards">
            {activeCards[active].map((card) => (
              <article key={card.title}>
                <div className="neo-card-icon">{card.icon}</div>
                <div>
                  <span>{card.eyebrow}</span>
                  <h4>{card.title}</h4>
                  <p>{card.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ModulesSection() {
  const { t } = useNamespace("landing");
  const modules = [
    {
      icon: <Icon name="docs" />,
      badge: t("modules.forms.badge"),
      title: t("modules.forms.title"),
      description: t("modules.forms.description"),
      points: t("modules.forms.points", { returnObjects: true }) as string[],
      href: "/assistant/forms",
    },
    {
      icon: <Icon name="docs" />,
      badge: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      description: t("modules.docs.description"),
      points: t("modules.docs.points", { returnObjects: true }) as string[],
      href: "/assistant/documents",
    },
  ];

  return (
    <section id="modules" className="neo-section">
      <div className="neo-container">
        <SectionTitle kicker={t("modules.kicker")} title={t("modules.headline")} description={t("modules.description")} center />
        <div className="neo-module-grid">
          {modules.map((module, index) => (
            <article key={module.badge} className="neo-module-card">
              <div className="neo-module-orb" aria-hidden="true"><span>{index === 0 ? "Forms" : "Docs"}</span></div>
              <div className="neo-card-icon">{module.icon}</div>
              <span>{module.badge}</span>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <ul>
                {module.points.map((point) => <li key={point}><Icon name="check" size={14} /> {point}</li>)}
              </ul>
              <ShellButton href={module.href} variant="ghost">{index === 0 ? t("modules.forms.cta") : t("modules.docs.cta")}<Icon name="arrow" /></ShellButton>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProofSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");

  return (
    <section className="neo-section neo-proof-section">
      <div className="neo-container neo-proof-layout">
        <div className="neo-proof-panel">
          <SectionTitle kicker={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} />
          <div className="neo-proof-score">
            <strong>98.2%</strong>
            <span>{t("whyTapiz.meta.matchScore")}</span>
          </div>
        </div>
        <div className="neo-proof-list">
          {rows.slice(0, 6).map((row, index) => (
            <article key={row.label}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{row.label}</h3>
                <p>{row.note}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="pricing" className="neo-section">
      <div className="neo-container">
        <SectionTitle kicker={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} center />
        <div className="neo-pricing-grid">
          {plans.map((plan) => (
            <article key={plan.type} className={`neo-plan-card ${plan.highlighted ? "is-highlighted" : ""}`}>
              {plan.badge && <span className="neo-plan-badge">{plan.badge}</span>}
              <h3>{plan.name}</h3>
              <div className="neo-price">{plan.price}{plan.period && <small>{plan.period}</small>}</div>
              <p>{plan.desc}</p>
              <ul>
                {plan.features.slice(0, plan.highlighted ? 8 : 6).map((feature) => <li key={feature}><Icon name="check" size={14} /> {feature}</li>)}
              </ul>
              <ShellButton href={plan.ctaLink} variant={plan.highlighted ? "primary" : "secondary"}>{plan.cta}<Icon name="arrow" /></ShellButton>
            </article>
          ))}
        </div>
        <p className="neo-pricing-note">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}

function FAQSection({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");

  return (
    <section id="faq" className="neo-section neo-faq-section">
      <div className="neo-container neo-faq-layout">
        <SectionTitle kicker={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="neo-faq-list">
          {items.map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary><span>{item.question}</span><i>+</i></summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");

  return (
    <section className="neo-cta-section">
      <div className="neo-container">
        <div className="neo-cta-card">
          <span>{t("cta.kicker")}</span>
          <h2>{t("cta.headline")}</h2>
          <p>{t("cta.description")}</p>
          <div className="neo-hero-actions">
            <ShellButton href={primaryHref}>{primaryLabel}<Icon name="arrow" /></ShellButton>
            {!isAuthenticated && <ShellButton href="/login" variant="secondary">{t("navbar.login")}</ShellButton>}
          </div>
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = useMemo(() => new Date().getFullYear(), []);

  return (
    <footer className="neo-footer">
      <div className="neo-container neo-footer-layout">
        <div className="neo-footer-brand">
          <Brand />
          <p>{t("footer.tagline")}</p>
          <small>© {year} Tapiz LMS</small>
        </div>
        <nav aria-label="Footer product links">
          <strong>{t("footer.columns.product")}</strong>
          <a href="#features">{t("footer.links.features")}</a>
          <a href="#pricing">{t("footer.links.pricing")}</a>
          <a href="#faq">{t("footer.links.faq")}</a>
        </nav>
        <nav aria-label="Footer access links">
          <strong>{t("footer.columns.access")}</strong>
          <Link to="/login">{t("footer.links.login")}</Link>
          <Link to="/register">{t("footer.links.register")}</Link>
          <Link to="/forgot-password">{t("footer.links.forgotPassword")}</Link>
        </nav>
        <nav aria-label="Footer system links">
          <strong>{t("footer.columns.system")}</strong>
          <Link to="/status">{t("footer.links.statusPage")}</Link>
          <Link to="/changelog">{t("footer.links.changelog")}</Link>
          <Link to="/privacy-policy">{t("footer.privacy")}</Link>
          <Link to="/terms-of-service">{t("footer.terms")}</Link>
        </nav>
      </div>
    </footer>
  );
}

function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 560);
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
      ↑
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
      <main className="tapiz-neo-landing">
        <div className="neo-bg-grid" aria-hidden="true" />
        <LandingHeader />
        <HeroSection />
        <ProductSection />
        <FeatureTabsSection />
        <ModulesSection />
        <ProofSection rows={whyRows} />
        <PricingSection />
        <FAQSection items={faqItems} />
        <CTASection />
        <LandingFooter />
        <BackToTopButton />
      </main>
    </>
  );
}
