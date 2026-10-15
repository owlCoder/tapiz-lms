import { startTransition, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Eye,
  Gear,
  Globe,
  HelpCircle,
  Info,
  Palette,
  Search,
  Shield,
  User,
} from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useAuth } from "../../features/auth";
import {
  AboutSection,
  AccessibilitySection,
  AccountSection,
  AppearanceSection,
  canSetEmailPreferences,
  GuideSection,
  LanguageSection,
  NotificationsSection,
  SecuritySection,
} from "../../features/settings";
import { useNamespace } from "../../i18n/useNamespace";
import { useMediaQuery } from "../../shared/hooks/useMediaQuery";
import { SettingsNav } from "./SettingsNav";
import { SettingsProfileCard } from "./SettingsProfileCard";
import {
  isSettingsSection,
  type SettingsSection,
  type SettingsSectionDefinition,
  type SettingsSectionGroup,
} from "./settingsSections.types";

const GROUP_LAYOUT: Array<{ key: string; ids: SettingsSection[] }> = [
  { key: "account", ids: ["account", "security"] },
  { key: "preferences", ids: ["appearance", "notifications", "accessibility", "language"] },
  { key: "help", ids: ["guide", "about"] },
];

/**
 * Settings: profile card and grouped navigation beside the selected section on large screens;
 * on phones a home list of sections that opens one section at a time with a way back.
 * The selected section lives in `?section=` so links and the back button keep working.
 */
export default function SettingsPage() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const requested = searchParams.get("section");
  const requestedId = isSettingsSection(requested) ? requested : null;

  const openSection = (id: SettingsSection | null) => {
    startTransition(() => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (id) next.set("section", id);
        else next.delete("section");
        next.delete("detail");
        return next;
        // On phones opening a section is a real history step, so the system back gesture returns
        // to the list; everything else replaces the entry.
      }, { replace: isDesktop || id === null });
    });
    if (!isDesktop) window.scrollTo({ top: 0 });
  };

  const startGuide = () => window.dispatchEvent(new CustomEvent("tapiz:open-guide"));

  const all: SettingsSectionDefinition[] = [
    { id: "account", label: t("nav.account"), description: t("page.descriptions.account"), icon: <User size={16} />, content: <AccountSection /> },
    { id: "security", label: t("page.security"), description: t("page.descriptions.security"), icon: <Shield size={16} />, content: <SecuritySection /> },
    { id: "appearance", label: t("nav.appearance"), description: t("page.descriptions.appearance"), icon: <Palette size={16} />, content: <AppearanceSection /> },
    { id: "notifications", label: t("nav.notifications"), description: t("page.descriptions.notifications"), icon: <Bell size={16} />, content: <NotificationsSection /> },
    { id: "accessibility", label: t("nav.accessibility"), description: t("page.descriptions.accessibility"), icon: <Eye size={16} />, content: <AccessibilitySection /> },
    { id: "language", label: t("nav.language"), description: t("page.descriptions.language"), icon: <Globe size={16} />, content: <LanguageSection /> },
    { id: "guide", label: t("nav.guide"), description: t("page.descriptions.guide"), icon: <HelpCircle size={16} />, content: <GuideSection onStartWizard={startGuide} /> },
    { id: "about", label: t("nav.about"), description: t("page.descriptions.about"), icon: <Info size={16} />, content: <AboutSection /> },
  ];
  const sections = canSetEmailPreferences(user?.role) ? all : all.filter((s) => s.id !== "notifications");

  const needle = query.trim().toLocaleLowerCase();
  const matches = (s: SettingsSectionDefinition) =>
    !needle || s.label.toLocaleLowerCase().includes(needle) || s.description.toLocaleLowerCase().includes(needle);
  const groups: SettingsSectionGroup[] = GROUP_LAYOUT.map(({ key, ids }) => ({
    key,
    label: t(`page.groups.${key}`),
    sections: sections.filter((s) => ids.includes(s.id) && matches(s)),
  }));

  // Desktop always shows a section (defaulting to the first); phones show the home list until
  // a section is picked.
  const active = sections.find((s) => s.id === requestedId) ?? (isDesktop ? sections[0] : null);

  const searchField = (
    <label className="relative block">
      <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-txt-4" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("page.search")}
        aria-label={t("page.search")}
        className="h-10 w-full rounded-xl border border-border/60 bg-ink-200 pl-10 pr-3 text-sm text-txt-1 placeholder:text-txt-4 focus:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-300/25"
      />
    </label>
  );

  const sectionBody = active ? (
    <section
      key={active.id}
      id={`settings-panel-${active.id}`}
      aria-labelledby={`settings-heading-${active.id}`}
      className="settings-panel-enter min-w-0 outline-none motion-reduce:animate-none"
    >
      <header className="mb-6 flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-300/10 text-primary-300 [&_svg]:size-5">
          {active.icon}
        </span>
        <div className="min-w-0">
          <h2 id={`settings-heading-${active.id}`} className="font-display text-xl font-semibold tracking-tight text-txt-1 sm:text-2xl">
            {active.label}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-txt-2">{active.description}</p>
        </div>
      </header>
      {active.content}
    </section>
  ) : null;

  return (
    <div className="pb-16">
      <PageHeader icon={<Gear size={18} />} title={t("sidebar.settings")} subtitle={t("page.intro")} />

      {isDesktop ? (
        <div className="mt-6 grid grid-cols-[17rem_minmax(0,1fr)] items-start gap-8">
          <aside className="sticky top-4 flex flex-col gap-4">
            <SettingsProfileCard />
            {searchField}
            <SettingsNav
              groups={groups}
              activeId={active?.id ?? null}
              onSelect={openSection}
              variant="rail"
              emptyLabel={t("page.searchEmpty")}
            />
          </aside>
          {sectionBody}
        </div>
      ) : active ? (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => openSection(null)}
            className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-xl px-1 text-sm font-semibold text-txt-2 transition-colors hover:text-txt-1"
          >
            <ArrowLeft size={16} />
            {t("page.back")}
          </button>
          {sectionBody}
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-5">
          <SettingsProfileCard />
          {searchField}
          <SettingsNav
            groups={groups}
            activeId={null}
            onSelect={openSection}
            variant="list"
            emptyLabel={t("page.searchEmpty")}
          />
        </div>
      )}
    </div>
  );
}
