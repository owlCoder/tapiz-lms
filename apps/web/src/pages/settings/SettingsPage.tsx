import {
  startTransition,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bell,
  Eye,
  Gear,
  Globe,
  HelpCircle,
  Info,
  Palette,
  Shield,
  User,
} from "@tapizlabs/ui";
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
import { SettingsMobileNav } from "./SettingsMobileNav";

type SettingsSection =
  | "account"
  | "security"
  | "appearance"
  | "notifications"
  | "accessibility"
  | "language"
  | "guide"
  | "about";

interface SectionDefinition {
  id: SettingsSection;
  label: string;
  description: string;
  icon: ReactNode;
  content: ReactNode;
}

const SECTION_IDS: SettingsSection[] = [
  "account",
  "security",
  "appearance",
  "notifications",
  "accessibility",
  "language",
  "guide",
  "about",
];

function isSettingsSection(value: string | null): value is SettingsSection {
  return value !== null && SECTION_IDS.includes(value as SettingsSection);
}

export default function SettingsPage() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const indicatorFrame = useRef<number | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });
  const requestedSection = searchParams.get("section");
  const activeId = isSettingsSection(requestedSection) ? requestedSection : "account";

  const openSection = (id: SettingsSection) => {
    startTransition(() => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.set("section", id);
        next.delete("detail");
        return next;
      }, { replace: true });
    });
  };

  const startGuide = () => window.dispatchEvent(new CustomEvent("tapiz:open-guide"));

  const entries: SectionDefinition[] = [
      {
        id: "account",
        label: t("nav.account"),
        description: t("page.descriptions.account"),
        icon: <User size={16} />,
        content: <AccountSection />,
      },
      {
        id: "security",
        label: t("page.security"),
        description: t("page.descriptions.security"),
        icon: <Shield size={16} />,
        content: <SecuritySection />,
      },
      {
        id: "appearance",
        label: t("nav.appearance"),
        description: t("page.descriptions.appearance"),
        icon: <Palette size={16} />,
        content: <AppearanceSection />,
      },
      {
        id: "notifications",
        label: t("nav.notifications"),
        description: t("page.descriptions.notifications"),
        icon: <Bell size={16} />,
        content: <NotificationsSection />,
      },
      {
        id: "accessibility",
        label: t("nav.accessibility"),
        description: t("page.descriptions.accessibility"),
        icon: <Eye size={16} />,
        content: <AccessibilitySection />,
      },
      {
        id: "language",
        label: t("nav.language"),
        description: t("page.descriptions.language"),
        icon: <Globe size={16} />,
        content: <LanguageSection />,
      },
      {
        id: "guide",
        label: t("nav.guide"),
        description: t("page.descriptions.guide"),
        icon: <HelpCircle size={16} />,
        content: <GuideSection onStartWizard={startGuide} />,
      },
      {
        id: "about",
        label: t("nav.about"),
        description: t("page.descriptions.about"),
        icon: <Info size={16} />,
        content: <AboutSection />,
      },
  ];
  const sections = canSetEmailPreferences(user?.role)
    ? entries
    : entries.filter((entry) => entry.id !== "notifications");

  const active = sections.find((section) => section.id === activeId) ?? sections[0];
  const activeIndex = sections.findIndex((section) => section.id === active?.id);

  useLayoutEffect(() => {
    const list = tabListRef.current;
    const tab = tabRefs.current[activeIndex];
    if (!list || !tab || activeIndex < 0) return;

    const updateIndicator = () => {
      if (indicatorFrame.current !== null) cancelAnimationFrame(indicatorFrame.current);
      indicatorFrame.current = requestAnimationFrame(() => {
        const next = { left: tab.offsetLeft, width: tab.offsetWidth, visible: true };
        setIndicator((current) => (
          current.left === next.left && current.width === next.width && current.visible
            ? current
            : next
        ));
        tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      });
    };

    updateIndicator();
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(list);
    observer.observe(tab);
    return () => {
      observer.disconnect();
      if (indicatorFrame.current !== null) cancelAnimationFrame(indicatorFrame.current);
    };
  }, [activeIndex, sections.length]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = sections.length - 1;
    else if (event.key === "ArrowRight") nextIndex = (index + 1) % sections.length;
    else nextIndex = (index - 1 + sections.length) % sections.length;
    tabRefs.current[nextIndex]?.focus();
    openSection(sections[nextIndex].id);
  };

  if (!active) return null;

  return (
    <div className="settings-page-shell pb-16">
      <header className="flex min-h-20 items-center border-b border-border/45">
        <div className="flex items-center gap-3">
          <span className="settings-heading-icon grid size-10 shrink-0 place-items-center rounded-xl border border-primary-300/15 bg-primary-300/7 text-primary-300 shadow-sm">
            <Gear size={19} />
          </span>
          <h1 className="font-display text-xl font-bold tracking-tight text-txt-1 sm:text-2xl">
            {t("sidebar.settings")}
          </h1>
        </div>
      </header>

      <div className="py-6 sm:py-8">
        <h2 className="font-display text-lg font-bold text-txt-1 sm:text-xl">
          {active.label}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-txt-2">
          {active.description}
        </p>
      </div>

      <div className="sticky top-14 z-20 -mx-4 border-b border-border/45 bg-ink-100/92 px-4 py-3 backdrop-blur-xl sm:top-0 sm:mx-0 sm:border-b-0 sm:bg-ink-100/88 sm:px-0">
        <div className="sm:hidden">
          <SettingsMobileNav
            activeId={active.id}
            label={t("page.chooseSection")}
            items={sections.map(({ id, label, icon }) => ({ id, label, icon }))}
            onChange={openSection}
          />
        </div>

        <div
          ref={tabListRef}
          role="tablist"
          aria-label={t("sidebar.settings")}
          className="settings-page-tabs relative hidden gap-1 overflow-x-auto rounded-2xl border border-border/45 bg-ink-200/38 p-1.5 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--color-txt-1)_2.5%,transparent)] sm:flex"
        >
          <span
            aria-hidden="true"
            className="settings-tab-indicator pointer-events-none absolute bottom-1.5 left-0 h-0.5 rounded-full bg-primary-300 transition-[transform,width,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              width: indicator.width,
              opacity: indicator.visible ? 1 : 0,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          />
          {sections.map((section, index) => {
            const selected = section.id === active.id;
            return (
              <button
                key={section.id}
                ref={(node) => { tabRefs.current[index] = node; }}
                id={`settings-tab-${section.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`settings-panel-${section.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => openSection(section.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`group relative z-10 inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-transparent px-3.5 py-2 text-sm font-semibold outline-none transition-[color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-primary-300/55 active:scale-[0.98] ${
                  selected
                    ? "text-txt-1"
                    : "text-txt-3 hover:text-txt-1"
                }`}
              >
                <span className={`grid size-6 place-items-center transition-[color,transform] duration-250 motion-reduce:transition-none ${selected ? "text-primary-300" : "text-txt-4 group-hover:-translate-y-px group-hover:text-txt-2"}`}>
                  {section.icon}
                </span>
                {section.label}
              </button>
            );
          })}
        </div>
      </div>

      <main
        key={active.id}
        id={`settings-panel-${active.id}`}
        role="tabpanel"
        aria-labelledby={`settings-tab-${active.id}`}
        tabIndex={-1}
        className="settings-panel-enter outline-none motion-reduce:animate-none"
      >
        <div className="py-8 sm:py-10">{active.content}</div>
      </main>
    </div>
  );
}
