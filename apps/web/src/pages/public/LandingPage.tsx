import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { usePlanData } from "../../features/plan/models/planData";
import {
  Badge,
  BarChart,
  Book,
  Button,
  Check,
  CheckCircle,
  Container,
  FileText,
  Info,
  Moon,
  QrCode,
  Sun,
  Users,
} from "@tapizlabs/ui";

type Metric = { value: string; label: string };
type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };
type ShowcaseCard = {
  icon: ReactNode;
  label: string;
  title: string;
  body: string;
};
type ModuleItem = ShowcaseCard & { points: string[]; wide?: boolean };

function routeTo(path: string) {
  window.location.href = path;
}

function SectionHeading({ kicker, title, description, center = false }: { kicker: string; title: string; description: string; center?: boolean }) {
  return (
    <div className={`landing-zero-section-heading ${center ? "is-centered" : ""}`}>
      <span>{kicker}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function LandingHeader() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const navItems = [
    { label: t("navbar.product"), href: "#product" },
    { label: t("features.kicker").replace("// ", ""), href: "#workflow" },
    { label: t("navbar.docs"), href: "#modules" },
    { label: t("navbar.pricing"), href: "#pricing" },
    { label: t("navbar.faq"), href: "#faq" },
  ];

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const primaryTarget = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("navbar.dashboard") : t("navbar.register");

  return (
    <header className="landing-zero-header">
      <Container size="lg" className="landing-zero-header-inner">
        <Link to="/" className="landing-zero-brand" onClick={() => setMenuOpen(false)}>
          <img src="/icon.svg" alt="Tapiz" />
          <span>
            <strong>Tapiz LMS</strong>
            <small>{t("hero.subtitle")}</small>
          </span>
        </Link>

        <nav className="landing-zero-desktop-nav" aria-label="Landing navigation">
          {navItems.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>

        <div className="landing-zero-actions">
          <div className="landing-zero-language"><LanguageSwitcher variant="full" /></div>
          <button
            type="button"
            className="landing-zero-icon-action"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {!isLoading && !isAuthenticated && (
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => routeTo("/login")}>{t("navbar.login")}</Button>
          )}
          {!isLoading && (
            <Button variant="brutal" size="sm" onClick={() => routeTo(primaryTarget)}>{primaryLabel}</Button>
          )}

          <button
            type="button"
            className="landing-zero-menu-button"
            aria-label={t("navbar.menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span />
            <span />
          </button>
        </div>
      </Container>

      {menuOpen && (
        <div className="landing-zero-mobile-panel">
          <nav aria-label="Mobile landing navigation">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>
            ))}
          </nav>
          <div className="landing-zero-mobile-actions">
            {!isAuthenticated && <Button variant="secondary" fullWidth onClick={() => routeTo("/login")}>{t("navbar.login")}</Button>}
            <Button variant="brutal" fullWidth onClick={() => routeTo(primaryTarget)}>{primaryLabel}</Button>
          </div>
        </div>
      )}
    </header>
  );
}

function CommandCenterVisual() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Metric[];
  const nav = t("hero.mockup.nav", { returnObjects: true }) as string[];
  const days = t("hero.mockup.days", { returnObjects: true }) as string[];
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="landing-zero-console" aria-label="Tapiz product preview">
      <div className="landing-zero-console-topbar">
        <div className="landing-zero-window-dots" aria-hidden="true"><i /><i /><i /></div>
        <strong>{t("hero.mockup.workspace")}</strong>
        <Badge variant="success">{t("hero.mockup.live")}</Badge>
      </div>

      <div className="landing-zero-console-grid">
        <aside className="landing-zero-console-nav">
          {nav.map((item, index) => (
            <span key={item} className={index === 0 ? "is-active" : ""}>{item}</span>
          ))}
        </aside>

        <div className="landing-zero-console-main">
          <div className="landing-zero-console-title-row">
            <div>
              <span>{t("hero.mockup.commandCenter")}</span>
              <h3>{t("features.assistants.headline")}</h3>
            </div>
            <div className="landing-zero-health"><CheckCircle size={15} /> {t("hero.mockup.systemHealth")}</div>
          </div>

          <div className="landing-zero-stat-cards">
            {stats.map((metric) => (
              <article key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>

          <div className="landing-zero-live-board">
            <article className="landing-zero-scan-card">
              <div className="landing-zero-qr-frame"><QrCode size={58} /></div>
              <span>{t("hero.mockup.qrSession")}</span>
              <strong>{t("hero.mockup.scanReady")}</strong>
            </article>

            <article className="landing-zero-chart-card">
              <div className="landing-zero-chart-head">
                <span>{t("hero.mockup.attendanceTrend")}</span>
                <strong>92%</strong>
              </div>
              <div className="landing-zero-bars" aria-hidden="true">
                {days.map((day, index) => (
                  <i key={`${day}-${index}`} style={{ height: `${42 + index * 6 + (index % 2) * 14}%` }}><span>{day}</span></i>
                ))}
              </div>
            </article>
          </div>

          <div className="landing-zero-activity-feed">
            <span>{t("hero.mockup.activity")}</span>
            {activities.slice(0, 3).map((activity) => <p key={activity}>{activity}</p>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroSection() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");
  const metrics = t("hero.metrics", { returnObjects: true }) as Metric[];
  const trustPoints = [t("hero.trustPoints.operations"), t("hero.trustPoints.security"), t("hero.trustPoints.rollout")];

  return (
    <section className="landing-zero-hero">
      <Container size="lg" className="landing-zero-hero-grid">
        <div className="landing-zero-hero-copy">
          <div className="landing-zero-hero-kicker">
            <Badge>{t("hero.badge")}</Badge>
            <span>{t("hero.subtitle")}</span>
          </div>

          <h1>{t("hero.headline")}</h1>
          <p>{t("hero.description")}</p>

          <div className="landing-zero-hero-actions">
            {!isLoading && <Button variant="brutal" size="xl" icon={<QrCode size={18} />} onClick={() => routeTo(primaryHref)}>{primaryLabel}</Button>}
            {!isLoading && !isAuthenticated && <Button variant="secondary" size="xl" icon={<Info size={18} />} onClick={() => routeTo("/login")}>{t("hero.haveAccount")}</Button>}
          </div>

          <div className="landing-zero-trust-list" aria-label="Trust points">
            {trustPoints.map((point) => <span key={point}><Check size={14} /> {point}</span>)}
          </div>

          <div className="landing-zero-hero-metrics">
            {metrics.map((metric) => (
              <article key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>
        </div>

        <CommandCenterVisual />
      </Container>
    </section>
  );
}

function ProductSection() {
  const { t } = useNamespace("landing");
  const cards: ShowcaseCard[] = [
    { icon: <QrCode size={22} />, label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
    { icon: <FileText size={22} />, label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <BarChart size={22} />, label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
    { icon: <CheckCircle size={22} />, label: t("features.security.twofa.label"), title: t("features.security.headline"), body: t("features.security.description") },
  ];

  return (
    <section id="product" className="landing-zero-section">
      <Container size="lg">
        <SectionHeading kicker={t("features.kicker")} title={t("features.headline")} description={t("features.description")} center />
        <div className="landing-zero-product-grid">
          {cards.map((card, index) => (
            <article key={card.title} className={index === 0 ? "is-primary" : ""}>
              <div className="landing-zero-card-icon">{card.icon}</div>
              <span>{card.label}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

function WorkflowSection() {
  const { t } = useNamespace("landing");
  const steps: ShowcaseCard[] = [
    { icon: <Users size={22} />, label: "01", title: t("features.assistants.headline"), body: t("features.assistants.description") },
    { icon: <QrCode size={22} />, label: "02", title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
    { icon: <FileText size={22} />, label: "03", title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <BarChart size={22} />, label: "04", title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
  ];

  return (
    <section id="workflow" className="landing-zero-section landing-zero-workflow-section">
      <Container size="lg" className="landing-zero-workflow-grid">
        <SectionHeading kicker={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} />
        <div className="landing-zero-workflow-list">
          {steps.map((step) => (
            <article key={step.label}>
              <div>{step.icon}</div>
              <span>{step.label}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

function ModulesSection() {
  const { t } = useNamespace("landing");
  const modules: ModuleItem[] = [
    {
      icon: <Book size={24} />,
      label: t("modules.forms.badge"),
      title: t("modules.forms.title"),
      body: t("modules.forms.description"),
      points: t("modules.forms.points", { returnObjects: true }) as string[],
      wide: true,
    },
    {
      icon: <FileText size={24} />,
      label: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      body: t("modules.docs.description"),
      points: t("modules.docs.points", { returnObjects: true }) as string[],
    },
    {
      icon: <BarChart size={24} />,
      label: t("features.assistants.analytics.label"),
      title: t("features.assistants.analytics.title"),
      body: t("features.assistants.analytics.body"),
      points: [t("hero.mockup.attendanceTrend"), t("whyTapiz.rows.2.note"), t("features.students.results.body")],
    },
  ];

  return (
    <section id="modules" className="landing-zero-section">
      <Container size="lg">
        <SectionHeading kicker={t("modules.kicker")} title={t("modules.headline")} description={t("modules.description")} center />
        <div className="landing-zero-module-grid">
          {modules.map((module) => (
            <article key={module.title} className={module.wide ? "is-wide" : ""}>
              <div className="landing-zero-card-icon">{module.icon}</div>
              <span>{module.label}</span>
              <h3>{module.title}</h3>
              <p>{module.body}</p>
              <ul>
                {module.points.slice(0, 3).map((point) => <li key={point}><Check size={15} /> {point}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

function ProofSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");

  return (
    <section className="landing-zero-section landing-zero-proof-section">
      <Container size="lg" className="landing-zero-proof-grid">
        <div className="landing-zero-proof-copy">
          <SectionHeading kicker={t("features.security.twofa.label")} title={t("features.security.headline")} description={t("features.security.description")} />
          <div className="landing-zero-security-panel">
            <div><CheckCircle size={20} /> {t("features.security.active")}</div>
            <strong>{t("features.security.twoFactor")}</strong>
            <p>{t("features.security.audit.body")}</p>
          </div>
        </div>

        <div className="landing-zero-proof-list">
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
      </Container>
    </section>
  );
}

function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="pricing" className="landing-zero-section">
      <Container size="lg">
        <SectionHeading kicker={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} center />
        <div className="landing-zero-pricing-grid">
          {plans.map((plan) => (
            <article key={plan.type} className={plan.highlighted ? "is-highlighted" : ""}>
              {plan.badge && <span className="landing-zero-plan-badge">{plan.badge}</span>}
              <h3>{plan.name}</h3>
              <div className="landing-zero-price">{plan.price}<small>{plan.period ? ` / ${plan.period}` : ""}</small></div>
              <p>{plan.desc}</p>
              <ul>
                {plan.features.map((feature) => <li key={feature}><Check size={15} /> {feature}</li>)}
              </ul>
              <Button variant={plan.highlighted ? "brutal" : "secondary"} fullWidth onClick={() => routeTo(plan.ctaLink)}>{plan.cta}</Button>
            </article>
          ))}
        </div>
        <p className="landing-zero-pricing-note">{t("pricing.footer")}</p>
      </Container>
    </section>
  );
}

function FAQSection({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");

  return (
    <section id="faq" className="landing-zero-section landing-zero-faq-section">
      <Container size="lg" className="landing-zero-faq-grid">
        <SectionHeading kicker={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="landing-zero-faq-list">
          {items.map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary><span>{item.question}</span><strong>+</strong></summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </Container>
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
    <section className="landing-zero-cta-section">
      <Container size="lg">
        <div className="landing-zero-cta-card">
          <span>{t("cta.kicker")}</span>
          <h2>{t("cta.headline")}</h2>
          <p>{t("cta.description")}</p>
          <div className="landing-zero-hero-actions">
            <Button variant="brutal" size="lg" icon={<QrCode size={18} />} onClick={() => routeTo(primaryHref)}>{primaryLabel}</Button>
            <Button variant="secondary" size="lg" onClick={() => routeTo("/login")}>{t("navbar.login")}</Button>
          </div>
        </div>
      </Container>
    </section>
  );
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = useMemo(() => new Date().getFullYear(), []);

  return (
    <footer className="landing-zero-footer">
      <Container size="lg" className="landing-zero-footer-grid">
        <div>
          <Link to="/" className="landing-zero-brand">
            <img src="/icon.svg" alt="Tapiz" />
            <span>
              <strong>Tapiz LMS</strong>
              <small>{t("footer.tagline")}</small>
            </span>
          </Link>
          <p>{t("hero.description")}</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link to="/privacy-policy">{t("footer.privacy")}</Link>
          <Link to="/terms-of-service">{t("footer.terms")}</Link>
          <Link to="/status">{t("footer.links.statusPage")}</Link>
          <Link to="/changelog">{t("footer.links.changelog")}</Link>
        </nav>
        <small>© {year} Tapiz LMS</small>
      </Container>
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
      <div className="tapiz-landing-zero selection:bg-[var(--color-primary-300)] selection:text-[var(--color-ink-000)]">
        <LandingHeader />
        <HeroSection />
        <ProductSection />
        <WorkflowSection />
        <ModulesSection />
        <ProofSection rows={whyRows} />
        <PricingSection />
        <FAQSection items={faqItems} />
        <CTASection />
        <LandingFooter />
        <BackToTopButton />
      </div>
    </>
  );
}
