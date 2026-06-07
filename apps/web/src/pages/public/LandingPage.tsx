import { useEffect, useState } from "react";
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
  FeatureCard,
  FeatureGrid,
  FileText,
  HeroFrame,
  Info,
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
  Users,
} from "@tapizlabs/ui";

const TRUST_POINTS = ["hero.trustPoints.operations", "hero.trustPoints.security", "hero.trustPoints.rollout"] as const;

type FAQItem = { question: string; answer: string };
type WhyRow = { label: string; note: string };

function SectionHeading({ eyebrow, title, description, align = "left" }: { eyebrow: string; title: string; description: string; align?: "left" | "center" }) {
  return (
    <div className={align === "center" ? "mx-auto mb-8 max-w-3xl text-center" : "mb-8 max-w-3xl"}>
      <div className="kicker">{eyebrow}</div>
      <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-[var(--color-txt-1)] md:text-5xl">{title}</h2>
      <p className="mt-4 text-base leading-7 text-[var(--color-txt-2)]">{description}</p>
    </div>
  );
}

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
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--color-txt-1)]">{t("hero.mockup.workspace")}</h3>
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
          <img src="/icon.svg" alt="Tapiz" className="h-11 w-11 shrink-0" />
          <span className="min-w-0">
            <span className="block text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)] lg:flex">
          <a className="hover:text-[var(--color-primary-300)]" href="#platforma">{t("navbar.product")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#prednosti">{t("features.kicker").replace("// ", "")}</a>
          <a className="hover:text-[var(--color-primary-300)]" href="#workflow">Tok rada</a>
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

function PlatformShowcase() {
  const { t } = useNamespace("landing");
  const showcaseCards = [
    {
      icon: <QrCode size={18} />,
      kicker: t("features.assistants.qr.label"),
      title: t("features.assistants.qr.title"),
      body: t("features.assistants.qr.body"),
      metric: "<2s",
      meta: "rolling QR",
    },
    {
      icon: <FileText size={18} />,
      kicker: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      body: t("modules.docs.description"),
      metric: "Docs",
      meta: "shared workspace",
    },
    {
      icon: <BarChart size={18} />,
      kicker: t("features.assistants.analytics.label"),
      title: t("features.assistants.analytics.title"),
      body: t("features.assistants.analytics.body"),
      metric: "24/7",
      meta: t("hero.mockup.live"),
    },
    {
      icon: <Users size={18} />,
      kicker: t("features.tabs.students"),
      title: t("features.students.headline"),
      body: t("features.students.description"),
      metric: "role-based",
      meta: t("features.security.active"),
    },
  ];

  return (
    <section>
      <Container size="lg" className="py-[var(--tapiz-space-section-y)]">
        <SectionHeading
          eyebrow={t("features.kicker")}
          title={t("features.headline")}
          description={t("features.description")}
        />

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-stretch">
          <SectionCard
            eyebrow={t("hero.mockup.commandCenter")}
            title={t("hero.mockup.workspace")}
            description={t("hero.description")}
            className="h-full border-[var(--color-border-hi)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-primary-300)_8%,transparent),transparent_48%)]"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {showcaseCards.map((item) => (
                <div key={item.title} className="flex h-full flex-col border border-[var(--color-border)] bg-[var(--color-ink-100)] p-4">
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center border border-[var(--color-border-hi)] bg-[color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-100))] text-[var(--color-primary-300)]">
                    {item.icon}
                  </div>
                  <div className="kicker">{item.kicker}</div>
                  <h3 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[var(--color-txt-1)]">{item.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-6 text-[var(--color-txt-2)]">{item.body}</p>
                  <div className="mt-4 flex items-end justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                    <strong className="text-2xl font-black tracking-[-0.04em] text-[var(--color-txt-1)]">{item.metric}</strong>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-txt-3)]">{item.meta}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <MetricCard label={t("navbar.features.qrAttendance")} value="<2s" trend="rolling QR" trendTone="positive" icon={<QrCode size={18} />} variant="raised" />
            <MetricCard label={t("navbar.features.scoresheets")} value="CSV/PDF" trend={t("features.assistants.scores.title")} trendTone="neutral" icon={<FileText size={18} />} variant="raised" />
            <MetricCard label={t("navbar.features.analytics")} value="24/7" trend={t("hero.mockup.live")} trendTone="warning" icon={<BarChart size={18} />} variant="raised" />
            <MetricCard label={t("navbar.features.security")} value="2FA" trend={t("features.security.active")} trendTone="positive" icon={<CheckCircle size={18} />} variant="raised" />
          </div>
        </div>
      </Container>
    </section>
  );
}

function WhyTapizHighlights({ rows }: { rows: WhyRow[] }) {
  const { t } = useNamespace("landing");
  const icons = [
    <Users key="users" size={18} />,
    <Users key="students" size={18} />,
    <QrCode key="qr" size={18} />,
    <Book key="forms" size={18} />,
    <FileText key="docs" size={18} />,
    <BarChart key="analytics" size={18} />,
  ];

  return (
    <section id="prednosti">
      <Container size="lg" className="pb-[calc(var(--tapiz-space-section-y)*1.1)]">
        <SectionHeading
          eyebrow={t("whyTapiz.kicker")}
          title={t("whyTapiz.headline")}
          description={t("whyTapiz.description")}
          align="center"
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.slice(0, 6).map((row, index) => (
            <SectionCard
              key={row.label}
              title={row.label}
              description={row.note}
              className={`h-full ${index === 0 ? "border-[var(--color-border-hi)] shadow-[var(--tapiz-shadow-brutal)]" : ""}`}
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center border border-[var(--color-border-hi)] bg-[color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-100))] text-[var(--color-primary-300)]">
                {icons[index] ?? <Info size={18} />}
              </div>
              <p className="text-sm leading-6 text-[var(--color-txt-2)]">{row.note}</p>
            </SectionCard>
          ))}
        </div>
      </Container>
    </section>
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
    },
    {
      icon: <FileText size={20} />,
      eyebrow: t("modules.docs.badge"),
      title: t("modules.docs.title"),
      description: t("modules.docs.description"),
      points: docsPoints,
    },
    {
      icon: <BarChart size={20} />,
      eyebrow: t("navbar.features.analytics"),
      title: t("features.assistants.analytics.title"),
      description: t("features.assistants.analytics.body"),
      points: analyticsPoints,
    },
  ];

  return (
    <section>
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading
          eyebrow={t("modules.kicker")}
          title={t("modules.headline")}
          description={t("modules.description")}
        />

        <div className="grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {cards.map((card) => (
            <SectionCard key={card.title} eyebrow={card.eyebrow} title={card.title} description={card.description} className="flex h-full flex-col">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center border border-[var(--color-border-hi)] bg-[color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-100))] text-[var(--color-primary-300)]">
                {card.icon}
              </div>
              <Stack gap="sm" className="flex-1">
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

function WorkflowSection() {
  const { t } = useNamespace("landing");
  const steps = [
    {
      id: "01",
      icon: <QrCode size={18} />,
      title: t("features.assistants.qr.title"),
      body: t("features.assistants.qr.body"),
    },
    {
      id: "02",
      icon: <Book size={18} />,
      title: t("modules.forms.title"),
      body: t("modules.forms.description"),
    },
    {
      id: "03",
      icon: <FileText size={18} />,
      title: t("modules.docs.title"),
      body: t("modules.docs.description"),
    },
    {
      id: "04",
      icon: <BarChart size={18} />,
      title: t("features.assistants.analytics.title"),
      body: t("features.assistants.analytics.body"),
    },
  ];

  return (
    <section id="workflow">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading
          eyebrow="// operativni tok"
          title="Kako Tapiz izgleda u stvarnom radu"
          description="Od evidencije prisustva do dokumenata i analitike — svi tokovi rada ostaju povezani, pregledni i spremni za rast institucije."
        />

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {steps.map((step) => (
            <div key={step.id} className="tapiz-step-card border border-[var(--color-border)] bg-[var(--color-ink-100)] p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center border border-[var(--color-border-hi)] bg-[color-mix(in_srgb,var(--color-primary-300)_8%,var(--color-ink-100))] text-[var(--color-primary-300)]">
                  {step.icon}
                </span>
                <span className="font-mono text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--color-txt-3)]">{step.id}</span>
              </div>
              <h3 className="text-xl font-semibold tracking-[-0.03em] text-[var(--color-txt-1)]">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--color-txt-2)]">{step.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function TestimonialsSection() {
  const { t } = useNamespace("landing");
  const items = [
    { initials: "A", title: t("features.tabs.assistants"), role: t("features.assistants.status.attendance"), quote: t("whyTapiz.description") },
    { initials: "S", title: t("features.tabs.students"), role: t("features.students.progress"), quote: t("features.students.description") },
    { initials: "TL", title: "Tapiz LMS", role: "Learning Management System", quote: t("cta.description") },
  ];

  return (
    <section>
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow="// iskustva" title="Za realne akademske procese" description="Tapiz je napravljen za nastavu, evidenciju i koordinaciju bez fragmentacije između više alata." />
        <div className="grid gap-5 lg:grid-cols-3">
          {items.map((item, index) => (
            <SectionCard key={item.title} className={index === 0 ? "border-[var(--color-border-hi)] shadow-[var(--tapiz-shadow-brutal)]" : ""}>
              <p className="text-xl leading-10 tracking-[-0.03em] text-[var(--color-txt-1)]">“{item.quote}”</p>
              <div className="mt-8 flex items-center gap-4 border-t border-[var(--color-border)] pt-4">
                <span className="inline-flex h-11 w-11 items-center justify-center border border-[var(--color-border)] bg-[var(--color-ink-100)] font-mono text-sm font-bold text-[var(--color-primary-300)]">
                  {item.initials}
                </span>
                <div>
                  <div className="font-semibold text-[var(--color-txt-1)]">{item.title}</div>
                  <div className="text-sm text-[var(--color-txt-3)]">{item.role}</div>
                </div>
              </div>
            </SectionCard>
          ))}
        </div>
      </Container>
    </section>
  );
}

function FaqItemRow({ item, open, onToggle }: { item: FAQItem; open: boolean; onToggle: () => void }) {
  return (
    <div className="tapiz-faq-item border-b border-[var(--color-border)]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-4 py-5 text-left text-lg font-semibold text-[var(--color-txt-1)] transition hover:text-[var(--color-primary-300)] sm:px-5"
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

function InteractiveFAQ({ items }: { items: FAQItem[] }) {
  const { t } = useNamespace("landing");
  const [openId, setOpenId] = useState<string>("faq-0");

  return (
    <section id="faq">
      <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
        <SectionHeading eyebrow={t("faq.badge")} title={t("faq.headline")} description={t("faq.description")} />
        <div className="overflow-hidden border border-[var(--color-border)] bg-[var(--color-ink-100)]">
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
  const footerLinks = [
    {
      title: t("footer.columns.product"),
      links: [
        { label: t("footer.links.features"), href: "#platforma", external: false },
        { label: t("footer.links.pricing"), href: "#paketi", external: false },
        { label: t("footer.links.faq"), href: "#faq", external: false },
      ],
    },
    {
      title: t("footer.columns.access"),
      links: [
        { label: t("footer.links.login"), href: "/login", external: true },
        { label: t("footer.links.register"), href: "/register", external: true },
        { label: t("footer.links.forgotPassword"), href: "/forgot-password", external: true },
      ],
    },
    {
      title: t("footer.columns.system"),
      links: [
        { label: t("footer.links.statusPage"), href: "/status", external: true },
        { label: t("footer.links.changelog"), href: "/changelog", external: true },
        { label: t("footer.privacy"), href: "/privacy-policy", external: true },
        { label: t("footer.terms"), href: "/terms-of-service", external: true },
      ],
    },
  ];

  return (
    <footer className="border-t border-[var(--color-border)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-ink-100)_76%,transparent),color-mix(in_srgb,var(--color-ink-000)_98%,transparent))]">
      <Container size="lg" className="py-12">
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-6">
            <SectionCard
              eyebrow={t("footer.status")}
              title="Tapiz LMS"
              description={t("footer.tagline")}
              className="border-[var(--color-border-hi)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-primary-300)_10%,transparent),transparent_62%)]"
            >
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4">
                  <img src="/icon.svg" alt="Tapiz" className="h-12 w-12 shrink-0" />
                  <div>
                    <div className="text-lg font-black tracking-[-0.04em] text-[var(--color-txt-1)]">Tapiz LMS</div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--color-txt-3)]">Learning Management System</div>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-txt-2)]">Platforma za prisustvo, predmete, dokumenta, forme i akademsku analitiku u jednom doslednom sistemu.</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[22rem] lg:grid-cols-1">
                  <Surface padding="sm" variant="muted"><div className="kicker">QR prisustvo</div><div className="mt-2 text-sm text-[var(--color-txt-2)]">&lt;2s · rolling QR</div></Surface>
                  <Surface padding="sm" variant="muted"><div className="kicker">Tapiz Docs</div><div className="mt-2 text-sm text-[var(--color-txt-2)]">Centralizovana dokumentacija</div></Surface>
                  <Surface padding="sm" variant="muted"><div className="kicker">Analitika</div><div className="mt-2 text-sm text-[var(--color-txt-2)]">Pregled po predmetu, grupi i studentu</div></Surface>
                </div>
              </div>
            </SectionCard>

            <div className="grid gap-4 md:grid-cols-2">
              <SectionCard eyebrow="// pravno" title={t("footer.privacy")} description="Posebne stranice sa politikom privatnosti i uslovima korišćenja su dostupne direktno iz footera i navigacije.">
                <div className="flex flex-wrap gap-3">
                  <Link to="/privacy-policy" className="inline-flex items-center border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-txt-1)] no-underline transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-primary-300)]">{t("footer.privacy")}</Link>
                  <Link to="/terms-of-service" className="inline-flex items-center border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-txt-1)] no-underline transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-primary-300)]">{t("footer.terms")}</Link>
                </div>
              </SectionCard>
              <SectionCard eyebrow="// pristup" title="Pokrenite platformu" description="Pristupite kontrolnoj tabli ili nastavite sa prijavom i registracijom kroz standardni Tapiz tok.">
                <div className="flex flex-wrap gap-3">
                  <Link to="/login" className="inline-flex items-center border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-txt-1)] no-underline transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-primary-300)]">{t("navbar.login")}</Link>
                  <Link to="/register" className="inline-flex items-center border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-txt-1)] no-underline transition hover:border-[var(--color-border-hi)] hover:text-[var(--color-primary-300)]">{t("navbar.register")}</Link>
                </div>
              </SectionCard>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3 xl:grid-cols-1">
            {footerLinks.map((column) => (
              <SectionCard key={column.title} title={column.title} className="h-full">
                <div className="space-y-3">
                  {column.links.map((link) => (
                    link.external ? (
                      <Link key={link.label} to={link.href} className="block text-sm text-[var(--color-txt-2)] no-underline transition hover:text-[var(--color-primary-300)]">
                        {link.label}
                      </Link>
                    ) : (
                      <a key={link.label} href={link.href} className="block text-sm text-[var(--color-txt-2)] no-underline transition hover:text-[var(--color-primary-300)]">
                        {link.label}
                      </a>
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
  const { user, isAuthenticated, isLoading } = useAuth();
  const plans = usePlanData();
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;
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
            <FeatureGrid>
              <FeatureCard variant="brutal" icon={<QrCode size={20} />} eyebrow={t("features.assistants.qr.label")} title={t("features.assistants.qr.title")} description={t("features.assistants.qr.body")} />
              <FeatureCard variant="raised" icon={<BarChart size={20} />} eyebrow={t("features.assistants.analytics.label")} title={t("features.assistants.analytics.title")} description={t("features.assistants.analytics.body")} />
              <FeatureCard variant="surface" icon={<FileText size={20} />} eyebrow={t("modules.docs.badge")} title={t("modules.docs.title")} description={t("modules.docs.description")} />
              <FeatureCard variant="surface" icon={<Users size={20} />} eyebrow={t("features.tabs.students")} title={t("features.students.headline")} description={t("features.students.description")} />
              <FeatureCard variant="raised" icon={<Book size={20} />} eyebrow={t("modules.forms.badge")} title={t("modules.forms.title")} description={t("modules.forms.description")} />
              <FeatureCard variant="brutal" icon={<CheckCircle size={20} />} eyebrow={t("features.security.twofa.label")} title={t("features.security.headline")} description={t("features.security.description")} />
            </FeatureGrid>
          </Container>
        </section>

        <PlatformShowcase />
        <WhyTapizHighlights rows={whyRows} />
        <ModuleSpotlight />
        <WorkflowSection />

        <section id="paketi">
          <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
            <SectionHeading eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} />
            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <div key={plan.type} className={`rounded-[inherit] ${plan.highlighted ? "bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-primary-300)_8%,transparent),transparent_38%)]" : ""}`}>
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

        <Container size="lg" className="pb-[var(--tapiz-space-section-y)]">
          <SectionHeading eyebrow={t("whyTapiz.kicker")} title={t("whyTapiz.headline")} description={t("whyTapiz.description")} />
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

        <TestimonialsSection />
        <InteractiveFAQ items={faqItems} />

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
        <BackToTopButton />
      </MarketingShell>
    </>
  );
}
