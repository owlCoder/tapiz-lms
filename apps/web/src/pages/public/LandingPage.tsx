import {
  Activity,
  ArrowRight,
  BarChart,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle,
  CheckSquare,
  Clock,
  FileUpload,
  GraduationCap,
  Layers,
  Lock,
  Play,
  QrCode,
  Table,
  Users,
} from "@tapizlabs/ui";
import { Link } from "react-router-dom";
import { Footer, Navbar } from "../../features/landing";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { SemesterTrack } from "../../shared/components/ui/SemesterTrack";
import "../../features/landing/styles/effects.css";
import "./landing-page.css";

const FEATURES = [
  ["attendance", QrCode],
  ["points", Table],
  ["quizzes", CheckSquare],
  ["materials", Layers],
  ["practical", FileUpload],
  ["announcements", Bell],
  ["exams", Calendar],
  ["analytics", BarChart],
] as const;

const ROLES = [
  ["students", GraduationCap],
  ["teachers", Users],
  ["institutions", BookOpen],
] as const;

const RECORDS = [
  ["history", Clock],
  ["kept", CheckCircle],
  ["access", Lock],
  ["export", Activity],
] as const;

const FAQ = ["account", "attendance", "points", "languages", "android"] as const;

export default function LandingPage() {
  const { t } = useNamespace("landing");
  return (
    <main className="lp-page landing">
      <SEOHead title={t("home.seoTitle")} description={t("home.lead")} canonical="/" />
      <Navbar />

      <section className="landing-hero">
        <div className="landing-hero__text">
          <h1>{t("home.title")}</h1>
          <p>{t("home.lead")}</p>
          <div className="landing-actions">
            <Link to="/login" className="landing-button is-primary">
              <Lock size={17} aria-hidden />
              {t("home.signIn")}
            </Link>
            <Link to="/product-tour" className="landing-button">
              <Play size={16} aria-hidden />
              {t("navbar.productTour")}
            </Link>
          </div>
        </div>

        <figure className="landing-preview">
          <figcaption>
            <span>{t("home.preview.caption")}</span>
            <span className="landing-pill">
              <Clock size={13} aria-hidden />
              {t("home.preview.week")}
            </span>
          </figcaption>
          <SemesterTrack
            weeks={15}
            current={12}
            label={t("home.preview.label")}
            marks={[
              { week: 7, label: t("home.preview.midterm"), tone: "plan" },
              { week: 12, label: t("home.preview.today"), tone: "now" },
              { week: 15, label: t("home.preview.exam"), tone: "exam" },
            ]}
          />
          <ul>
            {(["quiz", "project", "exam"] as const).map((key) => (
              <li key={key}>
                <Calendar size={16} aria-hidden />
                <span>{t(`home.preview.items.${key}.title`)}</span>
                <em>{t(`home.preview.items.${key}.when`)}</em>
              </li>
            ))}
          </ul>
        </figure>
      </section>

      <section id="roles" className="landing-section" aria-labelledby="roles-title">
        <h2 id="roles-title">{t("home.roles.title")}</h2>
        <div className="landing-grid is-three">
          {ROLES.map(([key, Icon]) => (
            <article key={key} className="landing-card">
              <span className="landing-icon" aria-hidden="true"><Icon size={20} /></span>
              <h3>{t(`home.roles.${key}.title`)}</h3>
              <ul className="landing-checks">
                {(t(`home.roles.${key}.points`, { returnObjects: true }) as string[]).map((point) => (
                  <li key={point}>
                    <CheckCircle size={16} aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section id="features" className="landing-section" aria-labelledby="features-title">
        <h2 id="features-title">{t("home.features.title")}</h2>
        <div className="landing-grid is-four">
          {FEATURES.map(([key, Icon]) => (
            <article key={key} className="landing-card">
              <span className="landing-icon" aria-hidden="true"><Icon size={20} /></span>
              <h3>{t(`home.features.${key}.title`)}</h3>
              <p>{t(`home.features.${key}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section" aria-labelledby="records-title">
        <div className="landing-band">
          <h2 id="records-title">{t("home.records.title")}</h2>
          <div className="landing-grid is-four">
            {RECORDS.map(([key, Icon]) => (
              <article key={key}>
                <Icon size={20} aria-hidden />
                <h3>{t(`home.records.${key}.title`)}</h3>
                <p>{t(`home.records.${key}.text`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="landing-section is-narrow" aria-labelledby="faq-title">
        <h2 id="faq-title">{t("home.faq.title")}</h2>
        {FAQ.map((key) => (
          <details key={key} className="landing-faq">
            <summary>{t(`home.faq.${key}.q`)}</summary>
            <p>{t(`home.faq.${key}.a`)}</p>
          </details>
        ))}
      </section>

      <section className="landing-section" aria-labelledby="start-title">
        <div className="landing-cta">
          <div>
            <h2 id="start-title">{t("home.start.title")}</h2>
            <p>{t("home.start.text")}</p>
          </div>
          <div className="landing-actions">
            <Link to="/register" className="landing-button is-dark">
              <ArrowRight size={17} aria-hidden />
              {t("home.start.register")}
            </Link>
            <Link to="/integration" className="landing-button is-outline">
              <BookOpen size={17} aria-hidden />
              {t("footer.links.forFaculties")}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
