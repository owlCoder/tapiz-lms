import { useState, type ReactNode } from "react";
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
  BarList,
  Book,
  Button,
  Check,
  CheckCircle,
  Cluster,
  ComparisonTable,
  Container,
  CTASection,
  DataTable,
  DonutMetric,
  FileText,
  Info,
  MarketingShell,
  MetricCard,
  MockupFrame,
  Moon,
  PricingCard,
  QrCode,
  SectionCard,
  Stack,
  Surface,
  Sun,
  Users,
} from "@tapizlabs/ui";

type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };
type PlatformCard = {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  body: string;
  metric: string;
  meta: string;
};

const scrollToSection = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

function SectionHeading({ eyebrow, title, description, align = "left" }: { eyebrow: string; title: string; description: string; align?: "left" | "center" }) {
  return (
    <div className={align === "center" ? "mx-auto mb-8 max-w-3xl text-center" : "mb-8 max-w-3xl"}>
      <div className="kicker">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-black tracking-[-0.055em] text-[var(--color-txt-1)] sm:text-4xl lg:text-5xl">{title}</h2>
      <p className="mt-4 text-sm leading-7 text-[var(--color-txt-2)] sm:text-base">{description}</p>
    </div>
  );
}

function LandingHeader() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  return (
    <header className="tapiz-landing-nav sticky top-0 z-40 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-000)_86%,transparent)] backdrop-blur-2xl">
      <Container size="lg" className="flex min-h-16 items-center justify-between gap-3 py-2">
        <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
          <img src="/icon.svg" alt="Tapiz" className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
          <span className="min-w-0">
            <span className="block truncate text-base font-black tracking-[-0.04em] text-[var(--color-txt-1)] sm:text-lg">Tapiz LMS</span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)] sm:block">Learning Management System</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)] lg:flex">
          <button className="transition hover:text-[var(--color-primary-300)]" onClick={() => scrollToSection("platforma")}>{t("navbar.product")}</button>
          <button className="transition hover:text-[var(--color-primary-300)]" onClick={() => scrollToSection("workflow")}>Tok rada</button>
          <button className="transition hover:text-[var(--color-primary-300)]" onClick={() => scrollToSection("paketi")}>{t("navbar.pricing")}</button>
          <button className="transition hover:text-[var(--color-primary-300)]" onClick={() => scrollToSection("faq")}>{t("navbar.faq")}</button>
        </nav>

        <Cluster gap="sm" className="shrink-0">
          <LanguageSwitcher variant="full" />
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            className="grid h-10 w-10 place-items-center border border-[var(--color-border)] bg-[var(--color-ink-100)] text-[var(--color-txt-2)] transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-txt-1)]"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {!isLoading && !isAuthenticated && (
            <>
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => { window.location.href = "/login"; }}>
                {t("navbar.login")}
              </Button>
              <Button variant="brutal" size="sm" onClick={() => { window.location.href = "/register"; }}>
                {t("navbar.register")}
              </Button>
            </>
          )}

          {!isLoading && isAuthenticated && (
            <Button variant="brutal" size="sm" onClick={() => { window.location.href = dashboardHref; }}>
              {t("navbar.dashboard")}
            </Button>
          )}
        </Cluster>
      </Container>
    </header>
  );
}

function ProductPreview() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Array<{ label: string; value: string }>;
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];
  const rows = [
    { feature: t("navbar.features.qrAttendance"), status: t("hero.mockup.live"), owner: t("features.tabs.assistants"), impact: "<2s rolling QR" },
    { feature: t("navbar.features.scoresheets"), status: t("features.assistants.status.active"), owner: t("features.tabs.assistants"), impact: "CSV/PDF" },
    { feature: t("modules.docs.title"), status: t("features.assistants.status.active"), owner: "Tapiz Docs", impact: t("modules.docs.badge") },
  ];

  return (
    <MockupFrame title="Tapiz Command Center" toolbar={<Badge variant="success">{t("hero.mockup.live")}</Badge>}>
      <Stack gap="md">
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.slice(0, 3).map((item) => (
            <MetricCard key={item.label} label={item.label} value={item.value} trend={t("hero.mockup.live")} trendTone="positive" variant="brutal" />
          ))}
        </div>

        <Surface variant="muted" padding="md">
          <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
            <DonutMetric value={92} label={t("hero.mockup.attendanceTrend")} caption="real-time signal" />
            <BarList
              items={[
                { label: t("navbar.features.qrAttendance"), value: 94 },
                { label: t("navbar.features.scoresheets"), value: 81 },
                { label: t("navbar.features.analytics"), value: 76 },
              ]}
              valueFormatter={(value) => `${value}%`}
            />
          </div>
        </Surface>

        <DataTable
          columns={[
            { id: "feature", header: t("whyTapiz.meta.capability"), cell: (row) => row.feature },
            { id: "status", header: t("hero.mockup.live"), cell: (row) => row.status },
            { id: "owner", header: t("navbar.sections.product"), cell: (row) => row.owner },
            { id: "impact", header: t("whyTapiz.meta.edge"), cell: (row) => row.impact },
          ]}
          data={rows}
          rowKey={(row) => row.feature}
          variant="enterprise"
          density="compact"
        />

        <div className="grid gap-2 sm:grid-cols-3">
          {activities.slice(0, 3).map((activity) => (
            <div key={activity} className="border border-[var(--color-border)] bg-[var(--color-ink-100)] px-3 py-2 text-xs text-[var(--color-txt-2)]">
              {activity}
            </div>
          ))}
        </div>
      </Stack>
    </MockupFrame>
  );
}

function HeroSection() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;

  return (
    <section className="tapiz-landing-hero overflow-hidden">
      <Container size="lg" className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:py-20">
        <div className="max-w-3xl">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Badge>{t("hero.badge")}</Badge>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--color-txt-3)]">{t("hero.subtitle")}</span>
          </div>
          <h1 className="text-4xl font-black leading-[0.95] tracking-[-0.07em] text-[var(--color-txt-1)] sm:text-6xl xl:text-7xl">
            {t("hero.headline")}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--color-txt-2)] sm:text-lg">
            {t("hero.description")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {!isLoading && (
              <>
                <Button variant="brutal" size="xl" icon={<QrCode size={18} />} onClick={() => { window.location.href = primaryHref; }}>
                  {primaryLabel}
                </Button>
                {!isAuthenticated && (
                  <Button variant="secondary" size="xl" icon={<Info size={18} />} onClick={() => { window.location.href = "/login"; }}>
                    {t("hero.haveAccount")}
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {metrics.slice(0, 3).map((metric) => (
              <div key={metric.label} className="tapiz-landing-stat">
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
        </div>
        <ProductPreview />
      </Container>
    </section>
  );
}

function PlatformSection() {
  const { t } = useNamespace("landing");
  const cards: PlatformCard[] = [
    { icon: <QrCode size={20} />, eyebrow: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body"), metric: "<2s", meta: "rolling QR" },
    { icon: <FileText size={20} />, eyebrow: t("modules.docs.badge"), title: t("modules.docs.title"), body: t("modules.docs.description"), metric: "Docs", meta: "workspace" },
    { icon: <Book size={20} />, eyebrow: t("modules.forms.badge"), title: t("modules.forms.title"), body: t("modules.forms.description"), metric: "Forms", meta: "shareable" },
    { icon: <BarChart size={20} />, eyebrow: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body"), metric: "24/7", meta: t("hero.mockup.live") },
    { icon: <Users size={20} />, eyebrow: t("features.tabs.students"), title: t("features.students.headline"), body: t("features.students.description"), metric: "RBAC", meta: "student view" },
    { icon: <CheckCircle size={20} />, eyebrow: t("features.security.twofa.label"), title: t("features.security.headline"), body: t("features.security.description"), metric: "2FA", meta: t("features.security.active") },
  ];

  return (
    <section id="platforma">
      <Container size="lg" className="py-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((item, index) => (
            <SectionCard key={item.title} className={`tapiz-feature-tile h-full ${index === 0 ? "is-primary" : ""}`}>
              <div className="mb-5 flex items-start justify-between gap-3">
                <span className="tapiz-feature-icon">{item.icon}</span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-txt-3)]">{item.metric}</span>
              </div>
              <div className="kicker">{item.eyebrow}</div>
              <h3 className="mt-2 text-xl font-black tracking-[-0.04em] text-[var(--color-txt-1)]">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--color-txt-2)]">{item.body}</p>
              <div className="mt-5 border-t border-[var(--color-border)] pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-txt-3)]">{item.meta}</div>
            </SectionCard>
          ))}
        </div>
      </Container>
    </section>
  );
}

function WorkflowSection() {
  const { t } = useNamespace("landing");
  const steps = [
    { id: "01", icon: <QrCode size={18} />, title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body") },
    { id: "02", icon: <Book size={18} />, title: t("modules.forms.title"), body: t("modules.forms.description") },
    { id: "03", icon: <FileText size={18} />, title: t("modules.docs.title"), body: t("modules.docs.description") },
    { id: "04", icon: <BarChart size={18} />, title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body") },
  ];

  return (
    <section id="workflow">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow="// operativni tok" title="Od ulaza u učionicu do izveštaja" description="Landing sada jasno vodi kroz ceo Tapiz proces: evidentiranje, organizacija materijala, dokumentacija i analitika bez prelamanja na manjim ekranima." />
        <div className="tapiz-workflow-grid">
          {steps.map((step) => (
            <div key={step.id} className="tapiz-step-card border border-[var(--color-border)] bg-[var(--color-ink-100)] p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="tapiz-feature-icon">{step.icon}</span>
                <span className="font-mono text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)]">{step.id}</span>
              </div>
              <h3 className="text-xl font-black tracking-[-0.04em] text-[var(--color-txt-1)]">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--color-txt-2)]">{step.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function AudienceSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");
  const highlights = rows.slice(0, 6);

  return (
    <section id="prednosti">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} align="center" />
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
          <SectionCard className="border-[var(--color-border-hi)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_12%,transparent),transparent_62%)] shadow-[var(--tapiz-shadow-brutal)]">
            <div className="kicker">Tapiz LMS</div>
            <h3 className="mt-3 text-3xl font-black tracking-[-0.055em] text-[var(--color-txt-1)]">Jedan sistem za asistente, studente i menadžment.</h3>
            <p className="mt-4 text-sm leading-7 text-[var(--color-txt-2)]">Vizuelni jezik je sada isti od hero sekcije do footera, sa površinama koje imaju jasan kontrast u light i dark temi.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <MetricCard label={t("navbar.features.qrAttendance")} value="<2s" trend="mobile-first" trendTone="positive" icon={<QrCode size={18} />} variant="raised" />
              <MetricCard label={t("navbar.features.analytics")} value="24/7" trend={t("hero.mockup.live")} trendTone="warning" icon={<BarChart size={18} />} variant="raised" />
            </div>
          </SectionCard>

          <div className="grid gap-4 sm:grid-cols-2">
            {highlights.map((row) => (
              <Surface key={row.label} padding="md" variant="muted" className="tapiz-benefit-card">
                <div className="flex items-start gap-3">
                  <Check size={15} className="mt-1 shrink-0 text-[var(--color-primary-300)]" />
                  <div>
                    <h3 className="font-semibold text-[var(--color-txt-1)]">{row.label}</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--color-txt-2)]">{row.note}</p>
                  </div>
                </div>
              </Surface>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="paketi">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div className="grid gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.type} className={plan.highlighted ? "tapiz-plan-highlight" : ""}>
              <PricingCard
                highlighted={plan.highlighted}
                name={plan.name}
                price={plan.period ? `${plan.price}` : plan.price}
                description={plan.desc}
                features={plan.features}
                cta={<Button variant={plan.highlighted ? "brutal" : "secondary"} fullWidth icon={<CheckCircle size={16} />} onClick={() => { window.location.href = plan.ctaLink; }}>{plan.cta}</Button>}
              />
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-[var(--color-txt-3)]">{t("pricing.footer")}</p>
      </Container>
    </section>
  );
}

function ComparisonSection({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");

  return (
    <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
      <SectionHeading eyebrow="// precizno poređenje" title="Zašto Tapiz umesto više nepovezanih alata" description="Tabela ostaje čitljiva na desktopu, a na manjim ekranima zadržava kontrast i jasno razdvajanje sadržaja." />
      <ComparisonTable
        rows={rows.map((row, index) => ({
          feature: (
            <div>
              <div className="font-semibold text-[var(--color-txt-1)]">{row.label}</div>
              <div className="mt-1 text-xs text-[var(--color-txt-3)]">{row.note}</div>
            </div>
          ),
          included: <span className="font-semibold text-[var(--color-primary-300)]">{index < 5 ? t("whyTapiz.legend.yes") : t("whyTapiz.legend.partial")}</span>,
          alternative: <span>{index < 2 ? t("whyTapiz.legend.no") : t("whyTapiz.legend.partial")}</span>,
        }))}
        featureHeader={t("whyTapiz.meta.capability")}
        includedHeader={t("whyTapiz.columns.tapiz")}
        alternativeHeader={t("whyTapiz.columns.old")}
      />
    </Container>
  );
}

function FaqItemRow({ item, open, onToggle }: { item: FAQItem; open: boolean; onToggle: () => void }) {
  return (
    <div className="tapiz-faq-item border-b border-[var(--color-border)] last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-4 py-5 text-left text-base font-semibold text-[var(--color-txt-1)] transition hover:text-[var(--color-primary-300)] sm:px-5 sm:text-lg"
      >
        <span>{item.question}</span>
        <span className={`tapiz-faq-plus ${open ? "is-open" : ""}`} aria-hidden="true">+</span>
      </button>
      <div className={`tapiz-faq-answer ${open ? "is-open" : ""}`}>
        <div className="overflow-hidden">
          <div className="px-4 pb-5 text-sm leading-7 text-[var(--color-txt-2)] sm:px-5">{item.answer}</div>
        </div>
      </div>
    </div>
  );
}

function FAQSection({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");
  const [openId, setOpenId] = useState("faq-0");

  return (
    <section id="faq">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} align="center" />
        <div className="mx-auto max-w-4xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-ink-100)] shadow-[var(--tapiz-shadow-soft)]">
          {items.map((item, index) => {
            const id = `faq-${index}`;
            return <FaqItemRow key={id} item={item} open={openId === id} onToggle={() => setOpenId((prev) => (prev === id ? "" : id))} />;
          })}
        </div>
      </Container>
    </section>
  );
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = new Date().getFullYear();
  const footerColumns = [
    { title: t("footer.columns.product"), links: [{ label: t("footer.links.features"), href: "#platforma" }, { label: t("footer.links.pricing"), href: "#paketi" }, { label: t("footer.links.faq"), href: "#faq" }] },
    { title: t("footer.columns.access"), links: [{ label: t("footer.links.login"), href: "/login" }, { label: t("footer.links.register"), href: "/register" }, { label: t("footer.links.forgotPassword"), href: "/forgot-password" }] },
    { title: t("footer.columns.system"), links: [{ label: t("footer.links.statusPage"), href: "/status" }, { label: t("footer.links.changelog"), href: "/changelog" }, { label: t("footer.privacy"), href: "/privacy-policy" }] },
  ];

  return (
    <footer className="border-t border-[var(--color-border)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-ink-100)_76%,transparent),var(--color-ink-000))]">
      <Container size="lg" className="py-10 sm:py-14">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <SectionCard className="border-[var(--color-border-hi)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_10%,transparent),transparent_65%)]">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <img src="/icon.svg" alt="Tapiz" className="h-12 w-12 shrink-0" />
                <div>
                  <div className="text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</div>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-txt-2)]">{t("footer.tagline")}</p>
                </div>
              </div>
              <Button variant="brutal" size="sm" onClick={() => { window.location.href = "/register"; }}>{t("navbar.register")}</Button>
            </div>
          </SectionCard>

          <div className="grid gap-4 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <SectionCard key={column.title} title={column.title} className="h-full">
                <div className="space-y-3">
                  {column.links.map((link) => (
                    link.href.startsWith("#") ? (
                      <a key={link.label} href={link.href} className="block text-sm text-[var(--color-txt-2)] no-underline transition hover:text-[var(--color-primary-300)]">{link.label}</a>
                    ) : (
                      <Link key={link.label} to={link.href} className="block text-sm text-[var(--color-txt-2)] no-underline transition hover:text-[var(--color-primary-300)]">{link.label}</Link>
                    )
                  ))}
                </div>
              </SectionCard>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-[var(--color-border)] pt-5 text-sm text-[var(--color-txt-3)] md:flex-row md:items-center md:justify-between">
          <span>© {year} Tapiz LMS</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/privacy-policy" className="text-[var(--color-txt-3)] no-underline transition hover:text-[var(--color-primary-300)]">{t("footer.privacy")}</Link>
            <Link to="/terms-of-service" className="text-[var(--color-txt-3)] no-underline transition hover:text-[var(--color-primary-300)]">{t("footer.terms")}</Link>
            <Link to="/status" className="text-[var(--color-txt-3)] no-underline transition hover:text-[var(--color-primary-300)]">{t("footer.links.statusPage")}</Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}

export default function LandingPage() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const faqItems = t("faq.items", { returnObjects: true }) as FAQItem[];
  const whyRows = t("whyTapiz.rows", { returnObjects: true }) as WhyRow[];
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";
  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");

  return (
    <>
      <SEOHead description={t("hero.description")} canonical="/" />
      <MarketingShell className="tapiz-landing-shell selection:bg-[var(--color-primary-300)] selection:text-[var(--color-ink-000)]">
        <LandingHeader />
        <HeroSection />
        <PlatformSection />
        <WorkflowSection />
        <AudienceSection rows={whyRows} />
        <PricingSection />
        <ComparisonSection rows={whyRows} />
        <FAQSection items={faqItems} />
        <CTASection
          eyebrow={t("cta.kicker")}
          title={t("cta.headline")}
          description={t("cta.description")}
          actions={
            <>
              <Button variant="brutal" size="lg" icon={<QrCode size={18} />} onClick={() => { window.location.href = primaryHref; }}>{primaryLabel}</Button>
              <Button variant="secondary" size="lg" icon={<CheckCircle size={18} />} onClick={() => { window.location.href = "/login"; }}>{t("navbar.login")}</Button>
            </>
          }
        />
        <LandingFooter />
      </MarketingShell>
    </>
  );
}
