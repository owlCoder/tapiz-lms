import { useState } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { usePlanData } from "../../features/plan/models/planData";
import {
  Accordion,
  Badge,
  BarChart,
  BarList,
  Book,
  Button,
  CalendarWeek,
  Check,
  CheckCircle,
  Cluster,
  ComparisonTable,
  Container,
  CTASection,
  DataTable,
  DonutMetric,
  FeatureCard,
  FeatureGrid,
  FileText,
  HeroFrame,
  Info,
  LogoCloud,
  MarketingShell,
  MetricCard,
  MockupFrame,
  Moon,
  PricingCard,
  QrCode,
  ResponsiveGrid,
  SectionCard,
  Stack,
  StatsBand,
  Surface,
  Sun,
  TestimonialCard,
  Users,
} from "@tapizlabs/ui";

const TRUST_POINTS = ["hero.trustPoints.operations", "hero.trustPoints.security", "hero.trustPoints.rollout"] as const;

type FAQItem = { question: string; answer: string };

function DashboardPreview() {
  const { t } = useNamespace("landing");
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Array<{ label: string; value: string }>;
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  const moduleRows = [
    { feature: t("navbar.features.qrAttendance"), status: t("hero.mockup.live"), owner: t("features.tabs.assistants"), impact: t("features.assistants.qr.title") },
    { feature: t("navbar.features.analytics"), status: t("features.assistants.status.active"), owner: t("features.tabs.assistants"), impact: t("features.assistants.analytics.title") },
    { feature: t("navbar.docs"), status: t("features.assistants.status.active"), owner: t("modules.kicker").replace("// ", ""), impact: t("modules.docs.title") },
  ];

  return (
    <MockupFrame title="Tapiz LMS" toolbar={<Badge variant="success">{t("hero.mockup.live")}</Badge>}>
      <Stack gap="md">
        <Cluster justify="between" align="start">
          <div>
            <div className="kicker">{t("hero.mockup.commandCenter")}</div>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--color-txt-1)]">
              {t("hero.mockup.workspace")}
            </h3>
          </div>
          <Badge>{t("hero.mockup.systemHealth")}</Badge>
        </Cluster>

        <div className="grid gap-3 md:grid-cols-3">
          {stats.map((item) => (
            <MetricCard
              key={item.label}
              label={item.label}
              value={item.value}
              trend={t("hero.mockup.live")}
              trendTone="positive"
              variant="brutal"
            />
          ))}
        </div>

        <Surface variant="muted" padding="md">
          <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
            <DonutMetric value={92} label={t("hero.mockup.attendanceTrend")} caption={t("hero.description")} />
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
          data={moduleRows}
          rowKey={(row) => row.feature}
          variant="enterprise"
          density="compact"
        />

        <div className="grid gap-2 md:grid-cols-3">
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

function LandingHeader() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  return (
    <header className="tapiz-landing-nav sticky top-0 z-40 border-b border-[color-mix(in_srgb,var(--color-border)_75%,transparent)] bg-[color-mix(in_srgb,var(--color-ink-000)_82%,transparent)] backdrop-blur-2xl">
      <Container size="lg" className="flex min-h-18 items-center justify-between gap-4 py-2">
        <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
          <img src="/icon.svg" alt="Tapiz" className="h-12 w-12 shrink-0" />
          <span className="min-w-0">
            <span className="block text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)] lg:flex">
          <a className="hover:text-[var(--color-primary-300)]" href="#platforma">{t("navbar.product")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#prednosti">{t("features.kicker").replace("// ", "")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#paketi">{t("navbar.pricing")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#faq">{t("navbar.faq")}</a>
        </nav>

        <Cluster gap="sm" className="shrink-0">
          <LanguageSwitcher variant="full" />
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            className="grid h-10 w-10 place-items-center border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-100)_88%,transparent)] text-[var(--color-txt-2)] transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-txt-1)]"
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

function ModuleSpotlight() {
  const { t } = useNamespace("landing");
  const formsPoints = t("modules.forms.points", { returnObjects: true }) as string[];
  const docsPoints = t("modules.docs.points", { returnObjects: true }) as string[];
  const analyticsPoints = [
    t("features.assistants.analytics.body"),
    t("whyTapiz.rows.2.note"),
    t("hero.mockup.attendanceTrend"),
  ];

  const cards = [
    {
      icon: <Book size={20} />,
      eyebrow: t("modules.forms.badge"),
      title: t("modules.forms.title"),
      description: t("modules.forms.description"),
      points: formsPoints,
      accent: "from-[color-mix(in_srgb,var(--color-primary-300)_16%,transparent)]",
    },
    {
      icon: <FileText size={20} />,
      eyebrow: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      description: t("modules.docs.description"),
      points: docsPoints,
      accent: "from-[color-mix(in_srgb,var(--color-signal-400)_12%,transparent)]",
    },
    {
      icon: <BarChart size={20} />,
      eyebrow: t("navbar.features.analytics"),
      title: t("features.assistants.analytics.title"),
      description: t("features.assistants.analytics.body"),
      points: analyticsPoints,
      accent: "from-[color-mix(in_srgb,var(--color-primary-500)_12%,transparent)]",
    },
  ];

  return (
    <section id="prednosti">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <div className="mb-8 max-w-3xl">
          <div className="kicker">{t("modules.kicker")}</div>
          <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)] md:text-5xl">
            {t("modules.headline")}
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--color-txt-2)]">
            {t("modules.description")}
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {cards.map((card) => (
            <SectionCard
              key={card.title}
              eyebrow={card.eyebrow}
              title={card.title}
              description={card.description}
              className={`overflow-hidden border-[var(--color-border-hi)] bg-[linear-gradient(180deg,transparent,transparent),radial-gradient(circle_at_top_left,var(--color-ink-100),transparent_58%)]`}
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center border border-[var(--color-border-hi)] bg-[color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-100))] text-[var(--color-primary-300)]">
                {card.icon}
              </div>
              <Stack gap="sm">
                {card.points.map((point) => (
                  <div key={point} className="flex items-start gap-2 text-sm leading-6 text-[var(--color-txt-2)]">
                    <Check size={14} className="mt-1 shrink-0 text-[var(--color-primary-300)]" />
                    <span>{point}</span>
                  </div>
                ))}
              </Stack>
            </SectionCard>
          ))}
        </div>
      </Container>
    </section>
  );
}

function InteractiveFAQ({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");
  const [openIds, setOpenIds] = useState<string[]>(["faq-0"]);
  return (
    <section id="faq">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <div className="mb-6 max-w-2xl">
          <div className="kicker">{t("faq.badge")}</div>
          <h2 className="mt-2 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)]">{t("faq.headline")}</h2>
          <p className="mt-3 text-[var(--color-txt-2)]">{t("faq.description")}</p>
        </div>
        <Accordion
          items={items.map((item, index) => ({ id: `faq-${index}`, title: item.question, content: item.answer }))}
          openIds={openIds}
          onToggle={(id) => setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [id]))}
        />
      </Container>
    </section>
  );
}

function LandingFooter() {
  const { t } = useNamespace("landing");
  const year = new Date().getFullYear();
  const footerLinks = [
    {
      title: t("footer.columns.product"),
      links: [
        { label: t("footer.links.features"), href: "#platforma" },
        { label: t("footer.links.pricing"), href: "#paketi" },
        { label: t("footer.links.faq"), href: "#faq" },
      ],
    },
    {
      title: t("footer.columns.access"),
      links: [
        { label: t("footer.links.login"), href: "/login" },
        { label: t("footer.links.register"), href: "/register" },
        { label: t("footer.links.forgotPassword"), href: "/forgot-password" },
      ],
    },
    {
      title: t("footer.columns.system"),
      links: [
        { label: t("footer.links.statusPage"), href: "/status" },
        { label: t("footer.links.changelog"), href: "/changelog" },
      ],
    },
  ];

  return (
    <footer className="border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-100)_88%,transparent)]">
      <Container size="lg" className="py-12">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <SectionCard
            eyebrow={t("footer.status")}
            title="Tapiz LMS"
            description={t("footer.tagline")}
            className="border-[var(--color-border-hi)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_10%,transparent),transparent_60%)]"
          >
            <div className="flex items-start gap-4">
              <img src="/icon.svg" alt="Tapiz" className="h-12 w-12 shrink-0" />
              <div>
                <div className="text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</div>
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</div>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Surface padding="sm" variant="muted">
                <div className="kicker">{t("navbar.features.qrAttendance")}</div>
                <div className="mt-2 text-sm text-[var(--color-txt-2)]">&lt;2s · rolling QR</div>
              </Surface>
              <Surface padding="sm" variant="muted">
                <div className="kicker">{t("modules.docs.badge")}</div>
                <div className="mt-2 text-sm text-[var(--color-txt-2)]">{t("modules.docs.title")}</div>
              </Surface>
              <Surface padding="sm" variant="muted">
                <div className="kicker">{t("navbar.features.analytics")}</div>
                <div className="mt-2 text-sm text-[var(--color-txt-2)]">{t("features.assistants.analytics.title")}</div>
              </Surface>
            </div>
          </SectionCard>

          <div className="grid gap-5 sm:grid-cols-3">
            {footerLinks.map((column) => (
              <div key={column.title}>
                <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-txt-3)]">{column.title}</div>
                <div className="space-y-2">
                  {column.links.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      className="block text-sm text-[var(--color-txt-2)] transition hover:text-[var(--color-primary-300)]"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-[var(--color-border)] pt-5 text-sm text-[var(--color-txt-3)] md:flex-row md:items-center md:justify-between">
          <span>© {year} Tapiz LMS</span>
          <Cluster gap="md">
            <span>{t("footer.privacy")}</span>
            <span>{t("footer.terms")}</span>
          </Cluster>
        </div>
      </Container>
    </footer>
  );
}

export default function LandingPage() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const plans = usePlanData();
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;
  const faqItems = t("faq.items", { returnObjects: true }) as FAQItem[];
  const moduleFormsPoints = t("modules.forms.points", { returnObjects: true }) as string[];
  const moduleDocsPoints = t("modules.docs.points", { returnObjects: true }) as string[];
  const whyRows = t("whyTapiz.rows", { returnObjects: true }) as Array<{ label: string; note: string }>;
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");

  return (
    <>
      <SEOHead description={t("hero.description")} canonical="/" />

      <MarketingShell className="tapiz-landing-shell selection:bg-[var(--color-primary-300)] selection:text-[var(--color-ink-000)]">
        <LandingHeader />

        <HeroFrame
          eyebrow={<><Badge>{t("hero.badge")}</Badge><span className="ml-3">{t("hero.subtitle")}</span></>}
          title={<>{t("hero.headline")}</>}
          description={t("hero.description")}
          actions={
            !isLoading && (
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
            )
          }
          meta={TRUST_POINTS.map((key) => t(key)).join(" · ")}
          visual={<DashboardPreview />}
        />

        <StatsBand
          items={metrics.map((metric, index) => ({
            value: metric.value,
            label: metric.label,
            description: [t("hero.trustPoints.operations"), t("hero.trustPoints.security"), t("hero.trustPoints.rollout")][index] ?? t("hero.subtitle"),
          }))}
        />

        <section id="platforma">
          <Container size="lg" className="py-[var(--tapiz-space-section-y)]">
            <Stack gap="xl">
              <div className="max-w-3xl">
                <div className="kicker">{t("features.kicker")}</div>
                <h2 className="mt-3 text-4xl font-semibold tracking-[-0.06em] text-[var(--color-txt-1)] md:text-6xl">
                  {t("features.headline")}
                </h2>
                <p className="mt-5 text-base leading-7 text-[var(--color-txt-2)]">
                  {t("features.description")}
                </p>
              </div>

              <FeatureGrid>
                <FeatureCard variant="brutal" icon={<QrCode size={20} />} eyebrow={t("features.assistants.qr.label")} title={t("features.assistants.qr.title")} description={t("features.assistants.qr.body")} />
                <FeatureCard variant="raised" icon={<BarChart size={20} />} eyebrow={t("features.assistants.analytics.label")} title={t("features.assistants.analytics.title")} description={t("features.assistants.analytics.body")} />
                <FeatureCard variant="surface" icon={<FileText size={20} />} eyebrow={t("modules.docs.badge")} title={t("modules.docs.title")} description={t("modules.docs.description")} />
                <FeatureCard variant="surface" icon={<Users size={20} />} eyebrow={t("features.tabs.students")} title={t("features.students.headline")} description={t("features.students.description")} />
                <FeatureCard variant="raised" icon={<CalendarWeek size={20} />} eyebrow={t("features.assistants.calendar.label")} title={t("features.assistants.calendar.title")} description={t("features.assistants.calendar.body")} />
                <FeatureCard variant="brutal" icon={<CheckCircle size={20} />} eyebrow={t("features.security.twofa.label")} title={t("features.security.headline")} description={t("features.security.description")} />
              </FeatureGrid>
            </Stack>
          </Container>
        </section>

        <section>
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <SectionCard
                eyebrow={t("modules.kicker")}
                title={t("modules.headline")}
                description={t("modules.description")}
                className="border-2 border-[var(--color-border-hi)] shadow-[var(--tapiz-shadow-brutal)]"
              >
                <Stack gap="md">
                  <Surface variant="muted" padding="md"><Book size={18} /> {t("modules.forms.title")}</Surface>
                  <Surface variant="muted" padding="md"><QrCode size={18} /> {t("navbar.features.qrAttendanceDesc")}</Surface>
                  <Surface variant="muted" padding="md"><FileText size={18} /> {t("modules.docs.title")}</Surface>
                  <Surface variant="muted" padding="md"><BarChart size={18} /> {t("features.assistants.analytics.title")}</Surface>
                </Stack>
              </SectionCard>

              <ResponsiveGrid min="16rem">
                <MetricCard label={t("features.assistants.status.attendance")} value="<2s" trend={t("features.assistants.qr.title")} trendTone="positive" icon={<CheckCircle size={18} />} variant="raised" />
                <MetricCard label={t("navbar.features.analytics")} value="24/7" trend={t("hero.mockup.live")} trendTone="warning" icon={<Info size={18} />} variant="raised" />
                <MetricCard label={t("navbar.features.scoresheets")} value="CSV/PDF" trend={t("features.assistants.scores.title")} trendTone="neutral" icon={<BarChart size={18} />} variant="raised" />
                <MetricCard label={t("navbar.features.security")} value="2FA" trend={t("features.security.active")} trendTone="positive" icon={<QrCode size={18} />} variant="raised" />
              </ResponsiveGrid>
            </div>
          </Container>
        </section>

        <LogoCloud
          title={t("whyTapiz.headline")}
          items={[
            { name: t("features.tabs.assistants") },
            { name: t("features.tabs.students") },
            { name: t("navbar.features.qrAttendance") },
            { name: t("modules.forms.title") },
            { name: t("modules.docs.title") },
            { name: t("navbar.features.analytics") },
          ]}
        />

        <ModuleSpotlight />

        <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard eyebrow={t("modules.forms.badge")} title={t("modules.forms.title")} description={t("modules.forms.description")}>
              <Stack gap="sm">
                {moduleFormsPoints.map((point) => <div key={point} className="flex gap-2 text-sm text-[var(--color-txt-2)]"><Check size={15} className="text-[var(--color-primary-300)]" /> {point}</div>)}
              </Stack>
            </SectionCard>
            <SectionCard eyebrow={t("modules.docs.badge")} title={t("modules.docs.title")} description={t("modules.docs.description")}>
              <Stack gap="sm">
                {moduleDocsPoints.map((point) => <div key={point} className="flex gap-2 text-sm text-[var(--color-txt-2)]"><Check size={15} className="text-[var(--color-primary-300)]" /> {point}</div>)}
              </Stack>
            </SectionCard>
          </div>
        </Container>

        <section id="paketi">
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <div className="mb-8 max-w-2xl">
              <div className="kicker">{t("pricing.badge")}</div>
              <h2 className="mt-2 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)]">{t("pricing.headline")}</h2>
              <p className="mt-3 text-[var(--color-txt-2)]">{t("pricing.description")}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.type}
                  className={`rounded-[inherit] ${plan.highlighted ? "bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-primary-300)_8%,transparent),transparent_38%)]" : ""}`}
                >
                  <PricingCard
                    highlighted={plan.highlighted}
                    name={plan.name}
                    price={plan.period ? `${plan.price}` : plan.price}
                    description={plan.desc}
                    features={plan.features}
                    cta={<Button variant={plan.highlighted ? "brutal" : "secondary"} fullWidth onClick={() => { window.location.href = plan.ctaLink; }}>{plan.cta}</Button>}
                  />
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-sm text-[var(--color-txt-3)]">{t("pricing.footer")}</p>
          </Container>
        </section>

        <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
          <div className="mb-6 max-w-2xl">
            <div className="kicker">{t("whyTapiz.kicker")}</div>
            <h2 className="mt-2 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)]">{t("whyTapiz.headline")}</h2>
            <p className="mt-3 text-[var(--color-txt-2)]">{t("whyTapiz.description")}</p>
          </div>
          <ComparisonTable
            rows={whyRows.map((row, index) => ({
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

        <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
          <div className="grid gap-5 lg:grid-cols-3">
            <TestimonialCard variant="brutal" author={t("features.tabs.assistants")} role={t("features.assistants.status.attendance")} quote={t("whyTapiz.description")} />
            <TestimonialCard author={t("features.tabs.students")} role={t("features.students.progress")} quote={t("features.students.description")} />
            <TestimonialCard author="Tapiz LMS" role="Learning Management System" quote={t("cta.description")} />
          </div>
        </Container>

        <InteractiveFAQ items={faqItems} />

        <CTASection
          eyebrow={t("cta.kicker")}
          title={t("cta.headline")}
          description={t("cta.description")}
          actions={
            <>
              <Button variant="brutal" size="lg" onClick={() => { window.location.href = primaryHref; }}>{primaryLabel}</Button>
              <Button variant="secondary" size="lg" onClick={() => { window.location.href = "/login"; }}>{t("navbar.login")}</Button>
            </>
          }
        />

        <LandingFooter />
      </MarketingShell>
    </>
  );
}
