import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Accordion,
  ArrowRight,
  Badge,
  BarChart,
  BarList,
  Book,
  Button as TapizButton,
  Calendar,
  Card,
  Check,
  CheckCircle,
  ChevronDown,
  ComparisonTable,
  Database,
  FileText,
  FormIcon,
  Globe,
  GraduationCap,
  LogoMark,
  Menu,
  MockupFrame,
  Moon,
  PricingCard,
  QrCode,
  ScoreRing,
  Server,
  Shield,
  Sparkline,
  StatsBand,
  Sun,
  Table,
  UserCheck,
  Users,
  X,
} from "@tapizlabs/ui";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { usePlanData } from "../../features/plan/models/planData";

type Metric = { value: string; label: string; description?: string };
type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };
type FeatureItem = { label: string; title: string; body: string; icon: ReactNode };
type FocusTab = "assistants" | "students" | "security";

const FOCUS_TABS: FocusTab[] = ["assistants", "students", "security"];

function navigateTo(href: string) {
  window.location.href = href;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="enterprise-brand" aria-label="Tapiz LMS">
      <span className="enterprise-brand-mark" aria-hidden="true">
        <LogoMark size={compact ? 24 : 28} />
      </span>
      {!compact && <span>Tapiz LMS</span>}
    </Link>
  );
}

function SectionHeader({ eyebrow, title, description, align = "left" }: { eyebrow: string; title: string; description: string; align?: "left" | "center" }) {
  return (
    <div className={`enterprise-section-header is-${align}`}>
      <Badge variant="info">{eyebrow.replace(/^\/\/\s*/, "")}</Badge>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function ActionButton({ children, href, variant = "primary", className = "" }: { children: ReactNode; href: string; variant?: "primary" | "secondary" | "ghost" | "brutal"; className?: string }) {
  const isAnchor = href.startsWith("#");

  if (isAnchor) {
    return (
      <a href={href} className={`enterprise-anchor-btn is-${variant} ${className}`}>
        <span>{children}</span>
        <ArrowRight size={15} />
      </a>
    );
  }

  return (
    <TapizButton
      variant={variant === "ghost" ? "outline-secondary" : variant}
      size="lg"
      className={`enterprise-action ${className}`}
      iconRight={<ArrowRight size={15} />}
      onClick={() => navigateTo(href)}
    >
      {children}
    </TapizButton>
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
    { label: t("features.kicker").replace(/^\/\/\s*/, ""), href: "#features" },
    { label: t("navbar.docs"), href: "#modules" },
    { label: t("navbar.pricing"), href: "#pricing" },
    { label: t("navbar.faq"), href: "#faq" },
  ];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header className="enterprise-header">
      <div className="enterprise-container enterprise-header-shell">
        <Brand />
        <nav className="enterprise-nav" aria-label="Landing navigation">
          {navItems.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <div className="enterprise-header-actions">
          <div className="enterprise-lang"><LanguageSwitcher variant="full" /></div>
          <button
            type="button"
            className="enterprise-icon-button"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          {!isAuthenticated && (
            <button type="button" className="enterprise-login" onClick={() => navigateTo("/login")}>{t("navbar.login")}</button>
          )}
          <button type="button" className="enterprise-dashboard" onClick={() => navigateTo(primaryHref)}>{primaryLabel}</button>
          <button
            type="button"
            className="enterprise-menu"
            aria-label={t("navbar.menu")}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="enterprise-mobile-panel" role="dialog" aria-label={t("navbar.menu")}>
          <div className="enterprise-mobile-panel-head">
            <Brand />
            <button type="button" className="enterprise-icon-button" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
          <nav aria-label="Mobile landing navigation">
            {navItems.map((item) => <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}
          </nav>
          <div className="enterprise-mobile-actions">
            {!isAuthenticated && <ActionButton href="/login" variant="secondary">{t("navbar.login")}</ActionButton>}
            <ActionButton href={primaryHref}>{primaryLabel}</ActionButton>
          </div>
        </div>
      )}
    </header>
  );
}

function HeroDashboard() {
  const { t } = useNamespace("landing");
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Metric[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];
  const days = t("hero.mockup.days", { returnObjects: true }) as string[];

  return (
    <div className="enterprise-dashboard-preview" aria-label="Tapiz dashboard preview">
      <MockupFrame title="tapiz · campus command" toolbar={<Badge variant="success">{t("hero.mockup.live")}</Badge>} className="enterprise-mockup-frame">
        <div className="enterprise-preview-grid">
          <Card variant="glass" className="enterprise-preview-main">
            <div className="enterprise-preview-topline">
              <Badge variant="info">{t("hero.mockup.workspace")}</Badge>
              <span>{t("features.assistants.status.active")}</span>
            </div>
            <h3>{t("hero.headline")}</h3>
            <p>{t("hero.description")}</p>
            <div className="enterprise-preview-progress">
              <div><strong>{stats[0]?.value ?? "92%"}</strong><span>{stats[0]?.label ?? t("hero.mockup.attendanceTrend")}</span></div>
              <ScoreRing value={92} label={t("hero.mockup.systemHealth")} size={116} className="enterprise-score-ring" />
            </div>
          </Card>

          <Card variant="raised" className="enterprise-preview-card enterprise-qr-card">
            <div className="enterprise-card-head"><QrCode size={17} /><span>{t("hero.mockup.qrSession")}</span></div>
            <div className="enterprise-qr-visual" aria-hidden="true">
              {Array.from({ length: 25 }).map((_, index) => <i key={index} className={index % 3 === 0 ? "is-filled" : ""} />)}
            </div>
            <strong>{t("hero.mockup.scanReady")}</strong>
            <small>{t("features.security.qr.body")}</small>
          </Card>

          <Card variant="raised" className="enterprise-preview-card">
            <div className="enterprise-card-head"><BarChart size={17} /><span>{t("features.assistants.analytics.label")}</span></div>
            <Sparkline values={[42, 48, 45, 61, 58, 72, 78, 86, 82, 92]} width={220} height={74} className="enterprise-sparkline" />
            <strong>{t("features.assistants.analytics.title")}</strong>
            <small>{t("features.assistants.analytics.body")}</small>
          </Card>

          <Card variant="raised" className="enterprise-preview-card enterprise-bar-card">
            <div className="enterprise-card-head"><Table size={17} /><span>{t("hero.mockup.attendanceTrend")}</span></div>
            <div className="enterprise-week-bars" aria-hidden="true">
              {days.slice(0, 7).map((day, index) => <span key={`${day}-${index}`} style={{ height: `${42 + index * 7 + (index % 2) * 8}%` }}><i>{day}</i></span>)}
            </div>
          </Card>

          <Card variant="raised" className="enterprise-preview-card enterprise-activity-card">
            <div className="enterprise-card-head"><CheckCircle size={17} /><span>{t("hero.mockup.activity")}</span></div>
            {activities.slice(0, 3).map((activity) => <p key={activity}>{activity}</p>)}
          </Card>
        </div>
      </MockupFrame>
      <div className="enterprise-hero-metrics" aria-label="Tapiz platform metrics">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </div>
        ))}
      </div>
    </div>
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
    <section className="enterprise-hero">
      <div className="enterprise-container enterprise-hero-layout">
        <div className="enterprise-hero-copy">
          <div className="enterprise-announcement">
            <Badge variant="success">{t("hero.badge")}</Badge>
            <span>{t("hero.subtitle")}</span>
          </div>
          <h1>{t("hero.headline")}</h1>
          <p>{t("hero.description")}</p>
          <div className="enterprise-hero-actions">
            <ActionButton href={primaryHref}>{primaryLabel}</ActionButton>
            {!isAuthenticated && <ActionButton href="/login" variant="secondary">{t("hero.haveAccount")}</ActionButton>}
          </div>
          <div className="enterprise-trust-strip">
            {trustPoints.map((point) => <span key={point}><Check size={14} />{point}</span>)}
          </div>
        </div>
        <HeroDashboard />
      </div>
    </section>
  );
}

function StatsSection() {
  const { t } = useNamespace("landing");
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];

  return (
    <StatsBand
      className="enterprise-stats-band"
      items={metrics.map((metric) => ({
        value: metric.value,
        label: metric.label,
        description: metric.value === "EU" ? t("footer.tagline") : t("hero.subtitle"),
      }))}
    />
  );
}

function ProductSection() {
  const { t } = useNamespace("landing");
  const productCards: FeatureItem[] = [
    { icon: <QrCode size={20} />, label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
    { icon: <Table size={20} />, label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <BarChart size={20} />, label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
    { icon: <Calendar size={20} />, label: t("features.assistants.calendar.label"), title: t("features.assistants.calendar.title"), body: t("features.assistants.calendar.body") },
    { icon: <Shield size={20} />, label: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
    { icon: <FileText size={20} />, label: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body") },
  ];

  return (
    <section id="product" className="enterprise-section enterprise-product-section">
      <div className="enterprise-container">
        <SectionHeader eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <div className="enterprise-feature-grid">
          {productCards.map((card, index) => (
            <Card key={card.title} variant={index === 0 ? "brutal" : "surface"} hover className="enterprise-feature-card">
              <div className="enterprise-feature-icon">{card.icon}</div>
              <span>{card.label}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkflowSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");
  const workflow = rows.slice(0, 6);

  return (
    <section id="features" className="enterprise-section enterprise-workflow-section">
      <div className="enterprise-container enterprise-workflow-layout">
        <div>
          <SectionHeader eyebrow={t("bento.kicker")} title={t("bento.headline")} description={t("bento.description")} />
          <Card variant="glass" className="enterprise-workflow-panel">
            <div className="enterprise-workflow-status">
              <div><Server size={18} /><span>{t("hero.mockup.commandCenter")}</span></div>
              <Badge variant="success">{t("footer.status")}</Badge>
            </div>
            <BarList
              items={workflow.slice(0, 4).map((row, index) => ({ label: row.label, value: 72 + index * 7, detail: row.note }))}
              valueFormatter={(value) => `${value}%`}
            />
          </Card>
        </div>
        <div className="enterprise-timeline">
          {workflow.map((row, index) => (
            <Card key={row.label} variant="surface" hover className="enterprise-timeline-row">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{row.label}</h3>
                <p>{row.note}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function FocusSection() {
  const { t } = useNamespace("landing");
  const [active, setActive] = useState<FocusTab>("assistants");
  const focusContent: Record<FocusTab, { title: string; description: string; icon: ReactNode; cards: FeatureItem[] }> = {
    assistants: {
      icon: <UserCheck size={18} />,
      title: t("features.assistants.headline"),
      description: t("features.assistants.description"),
      cards: [
        { icon: <QrCode size={18} />, label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
        { icon: <Table size={18} />, label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
        { icon: <BarChart size={18} />, label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
      ],
    },
    students: {
      icon: <Users size={18} />,
      title: t("features.students.headline"),
      description: t("features.students.description"),
      cards: [
        { icon: <QrCode size={18} />, label: t("features.students.qr.label"), title: t("features.students.qr.title"), body: t("features.students.qr.body") },
        { icon: <BarChart size={18} />, label: t("features.students.results.label"), title: t("features.students.results.title"), body: t("features.students.results.body") },
        { icon: <Calendar size={18} />, label: t("features.students.calendar.label"), title: t("features.students.calendar.title"), body: t("features.students.calendar.body") },
      ],
    },
    security: {
      icon: <Shield size={18} />,
      title: t("features.security.headline"),
      description: t("features.security.description"),
      cards: [
        { icon: <Shield size={18} />, label: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
        { icon: <QrCode size={18} />, label: t("features.security.qr.label"), title: t("features.security.qr.title"), body: t("features.security.qr.body") },
        { icon: <Database size={18} />, label: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body") },
      ],
    },
  };
  const content = focusContent[active];

  return (
    <section className="enterprise-section enterprise-focus-section">
      <div className="enterprise-container">
        <div className="enterprise-focus-head">
          <SectionHeader eyebrow={t("navbar.sections.product")} title={content.title} description={content.description} />
          <div className="enterprise-segmented" role="tablist" aria-label="Tapiz platform focus">
            {FOCUS_TABS.map((tab) => (
              <button key={tab} type="button" role="tab" aria-selected={active === tab} className={active === tab ? "is-active" : ""} onClick={() => setActive(tab)}>
                {focusContent[tab].icon}
                <span>{t(`features.tabs.${tab}`)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="enterprise-focus-layout">
          <MockupFrame title={t(`features.tabs.${active}`)} className="enterprise-focus-mockup">
            <div className="enterprise-focus-screen">
              <div className="enterprise-focus-screen-head">
                <div>
                  <Badge variant="info">{t(`features.tabs.${active}`)}</Badge>
                  <h3>{content.title}</h3>
                </div>
                <ScoreRing value={active === "security" ? 100 : active === "students" ? 84 : 92} label={active === "security" ? t("features.security.active") : t("features.assistants.status.present")} size={106} className="enterprise-score-ring" />
              </div>
              <div className="enterprise-focus-list">
                {content.cards.map((card) => (
                  <article key={card.title}>
                    <span>{card.icon}</span>
                    <div>
                      <strong>{card.title}</strong>
                      <p>{card.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </MockupFrame>
          <div className="enterprise-focus-cards">
            {content.cards.map((card) => (
              <Card key={card.title} variant="surface" hover className="enterprise-focus-card">
                <div className="enterprise-feature-icon">{card.icon}</div>
                <span>{card.label}</span>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </Card>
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
    <section id="modules" className="enterprise-section enterprise-modules-section">
      <div className="enterprise-container">
        <SectionHeader eyebrow={t("modules.kicker")} title={t("modules.headline")} description={t("modules.description")} align="center" />
        <div className="enterprise-module-grid">
          {modules.map((module) => (
            <Card key={module.badge} variant="brutal" className="enterprise-module-card">
              <div className="enterprise-module-icon">{module.icon}</div>
              <Badge variant="info">{module.badge}</Badge>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <ul>
                {module.points.map((point) => <li key={point}><Check size={14} />{point}</li>)}
              </ul>
              <ActionButton href={module.href} variant="secondary">{module.cta}</ActionButton>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComparisonSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");
  const comparisonRows = rows.slice(0, 6).map((row, index) => ({
    feature: row.label,
    included: index < 4 ? t("whyTapiz.legend.yes") : t("whyTapiz.legend.partial"),
    alternative: index < 2 ? t("whyTapiz.legend.partial") : t("whyTapiz.legend.no"),
  }));

  return (
    <section className="enterprise-section enterprise-comparison-section">
      <div className="enterprise-container enterprise-comparison-layout">
        <div>
          <SectionHeader eyebrow={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} />
          <div className="enterprise-comparison-score">
            <strong>98.2%</strong>
            <span>{t("whyTapiz.meta.matchScore")}</span>
          </div>
        </div>
        <ComparisonTable
          className="enterprise-comparison-table"
          featureHeader={t("whyTapiz.meta.capability")}
          includedHeader={t("whyTapiz.columns.tapiz")}
          alternativeHeader={t("whyTapiz.columns.old")}
          rows={comparisonRows}
        />
      </div>
    </section>
  );
}

function SecuritySection() {
  const { t } = useNamespace("landing");
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const securityItems = [
    { icon: <Shield size={18} />, title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
    { icon: <QrCode size={18} />, title: t("features.security.qr.title"), body: t("features.security.qr.body") },
    { icon: <Database size={18} />, title: t("features.security.audit.title"), body: t("features.security.audit.body") },
    { icon: <Users size={18} />, title: t("features.security.privacy.title"), body: t("features.security.privacy.body") },
  ];

  return (
    <section className="enterprise-section enterprise-security-section">
      <div className="enterprise-container enterprise-security-grid">
        <Card variant="brutal" className="enterprise-security-hero">
          <Badge variant="success">{t("features.security.active")}</Badge>
          <h2>{t("features.security.headline")}</h2>
          <p>{t("features.security.description")}</p>
          <div className="enterprise-security-row">
            <span><Globe size={17} />{metrics[2]?.label ?? "EU"}</span>
            <span><Server size={17} />{t("hero.mockup.systemHealth")}</span>
            <span><GraduationCap size={17} />{t("hero.trustPoints.rollout")}</span>
          </div>
        </Card>
        <div className="enterprise-security-list">
          {securityItems.map((item) => (
            <Card key={item.title} variant="surface" className="enterprise-security-item">
              <span>{item.icon}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            </Card>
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
    <section id="pricing" className="enterprise-section enterprise-pricing-section">
      <div className="enterprise-container">
        <SectionHeader eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div className="enterprise-pricing-grid">
          {plans.map((plan) => (
            <PricingCard
              key={plan.type}
              className="enterprise-pricing-card"
              highlighted={plan.highlighted}
              name={<><span>{plan.name}</span>{plan.badge && <Badge variant={plan.highlighted ? "success" : "muted"}>{plan.badge}</Badge>}</>}
              price={<>{plan.price}{plan.period && <small>{plan.period}</small>}</>}
              description={plan.desc}
              features={plan.features}
              cta={<ActionButton href={plan.ctaLink} variant={plan.highlighted ? "primary" : "secondary"} className="is-full">{plan.cta}</ActionButton>}
            />
          ))}
        </div>
        <p className="enterprise-pricing-note">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}

function FAQSection({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");
  const [openIds, setOpenIds] = useState(["faq-0"]);

  return (
    <section id="faq" className="enterprise-section enterprise-faq-section">
      <div className="enterprise-container enterprise-faq-layout">
        <SectionHeader eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <Accordion
          className="enterprise-faq-accordion"
          openIds={openIds}
          onToggle={(id) => setOpenIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [id])}
          items={items.map((item, index) => ({
            id: `faq-${index}`,
            title: item.question,
            content: item.answer,
            meta: <ChevronDown size={14} />,
          }))}
        />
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
    <section className="enterprise-section enterprise-cta-section">
      <div className="enterprise-container">
        <Card variant="brutal" className="enterprise-cta-card">
          <Badge variant="success">{t("cta.kicker").replace(/^\/\/\s*/, "")}</Badge>
          <h2>{t("cta.headline")}</h2>
          <p>{t("cta.description")}</p>
          <div className="enterprise-hero-actions">
            <ActionButton href={primaryHref}>{primaryLabel}</ActionButton>
            {!isAuthenticated && <ActionButton href="/login" variant="secondary">{t("navbar.login")}</ActionButton>}
          </div>
        </Card>
      </div>
    </section>
  );
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = useMemo(() => new Date().getFullYear(), []);

  return (
    <footer className="enterprise-footer">
      <div className="enterprise-container enterprise-footer-grid">
        <div className="enterprise-footer-brand">
          <Brand />
          <p>{t("footer.tagline")}</p>
          <small>© {year} Tapiz LMS</small>
        </div>
        <nav aria-label="Footer product links">
          <strong>{t("footer.columns.product")}</strong>
          <a href="#product">{t("footer.links.features")}</a>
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
      <main className="tapiz-enterprise-landing">
        <LandingHeader />
        <HeroSection />
        <StatsSection />
        <ProductSection />
        <WorkflowSection rows={whyRows} />
        <FocusSection />
        <ModulesSection />
        <ComparisonSection rows={whyRows} />
        <SecuritySection />
        <PricingSection />
        <FAQSection items={faqItems} />
        <CTASection />
        <LandingFooter />
        <BackToTopButton />
      </main>
    </>
  );
}
