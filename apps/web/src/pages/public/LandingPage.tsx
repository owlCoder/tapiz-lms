import { Link } from "react-router-dom";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { usePlanData } from "../../features/plan/models/planData";
import {
  BarChart,
  BarList,
  Badge,
  Book,
  Button,
  CalendarWeek,
  Check,
  CheckCircle,
  Cluster,
  Container,
  CTASection,
  DataTable,
  DonutMetric,
  FAQSection,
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
  Sun,
  Surface,
  TestimonialCard,
  Users,
} from "@tapizlabs/ui";

const TRUST_POINTS = ["hero.trustPoints.operations", "hero.trustPoints.security", "hero.trustPoints.rollout"] as const;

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
    <header className="tapiz-landing-nav sticky top-0 z-40 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-ink-000)_92%,transparent)] backdrop-blur-xl">
      <Container size="lg" className="flex min-h-18 items-center justify-between gap-4 py-2">
        <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
          <img src="/icon.svg" alt="Tapiz" className="h-11 w-11 border-2 border-[var(--color-border-hi)] shadow-[5px_5px_0_var(--color-txt-1)]" />
          <span className="min-w-0">
            <span className="block text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)] lg:flex">
          <a className="hover:text-[var(--color-primary-300)]" href="#platforma">{t("navbar.product")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#moduli">{t("navbar.docs")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#pricing">{t("navbar.pricing")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#faq">{t("navbar.faq")}</a>
        </nav>

        <Cluster gap="sm" className="shrink-0">
          <LanguageSwitcher variant="full" />
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            className="grid h-9 w-9 place-items-center border border-[var(--color-border)] bg-[var(--color-ink-100)] text-[var(--color-txt-2)] transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-txt-1)]"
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

export default function LandingPage() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const plans = usePlanData();
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;
  const faqItems = t("faq.items", { returnObjects: true }) as Array<{ question: string; answer: string }>;
  const moduleFormsPoints = t("modules.forms.points", { returnObjects: true }) as string[];
  const moduleDocsPoints = t("modules.docs.points", { returnObjects: true }) as string[];
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  const primaryHref = isAuthenticated ? dashboardHref : "/register";
  const primaryLabel = isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount");

  return (
    <>
      <SEOHead
        description={t("hero.description")}
        canonical="/"
      />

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

        <section id="moduli">
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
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
            { name: t("navbar.features.scoresheets") },
            { name: t("navbar.features.analytics") },
            { name: t("navbar.features.security") },
          ]}
        />

        <Container size="lg" className="py-[var(--tapiz-space-section-y)]">
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard eyebrow={t("modules.forms.badge")} title={t("modules.forms.title")} description={t("modules.forms.description")}>
              <Stack gap="sm">
                {moduleFormsPoints.map((point) => <div key={point} className="flex gap-2 text-sm text-[var(--color-txt-2)]"><Check size={15} /> {point}</div>)}
              </Stack>
            </SectionCard>
            <SectionCard eyebrow={t("modules.docs.badge")} title={t("modules.docs.title")} description={t("modules.docs.description")}>
              <Stack gap="sm">
                {moduleDocsPoints.map((point) => <div key={point} className="flex gap-2 text-sm text-[var(--color-txt-2)]"><Check size={15} /> {point}</div>)}
              </Stack>
            </SectionCard>
          </div>
        </Container>

        <section id="pricing">
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <div className="mb-8 max-w-2xl">
              <div className="kicker">{t("pricing.badge")}</div>
              <h2 className="mt-2 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)]">{t("pricing.headline")}</h2>
              <p className="mt-3 text-[var(--color-txt-2)]">{t("pricing.description")}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <PricingCard
                  key={plan.type}
                  highlighted={plan.highlighted}
                  name={plan.name}
                  price={plan.period ? `${plan.price}` : plan.price}
                  description={plan.desc}
                  features={plan.features}
                  cta={<Button variant={plan.highlighted ? "brutal" : "secondary"} fullWidth onClick={() => { window.location.href = plan.ctaLink; }}>{plan.cta}</Button>}
                />
              ))}
            </div>
            <p className="mt-6 text-center text-sm text-[var(--color-txt-3)]">{t("pricing.footer")}</p>
          </Container>
        </section>

        <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
          <div className="grid gap-5 lg:grid-cols-3">
            <TestimonialCard variant="brutal" author={t("features.tabs.assistants")} role={t("features.assistants.status.attendance")} quote={t("whyTapiz.description")} />
            <TestimonialCard author={t("features.tabs.students")} role={t("features.students.progress")} quote={t("features.students.description")} />
            <TestimonialCard author="Tapiz LMS" role="Learning Management System" quote={t("cta.description")} />
          </div>
        </Container>

        <section id="faq">
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <FAQSection title={t("faq.headline")} description={t("faq.description")} items={faqItems} />
          </Container>
        </section>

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

        <footer className="border-t border-[var(--color-border)] py-8">
          <Container size="lg" className="flex flex-col gap-3 text-sm text-[var(--color-txt-3)] md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} Tapiz LMS · {t("footer.tagline")}</span>
            <Cluster gap="md">
              <a className="hover:text-[var(--color-primary-300)]" href="/status">{t("footer.links.statusPage")}</a>
              <a className="hover:text-[var(--color-primary-300)]" href="/changelog">{t("footer.links.changelog")}</a>
              <a className="hover:text-[var(--color-primary-300)]" href="/login">{t("navbar.login")}</a>
            </Cluster>
          </Container>
        </footer>
      </MarketingShell>
    </>
  );
}
