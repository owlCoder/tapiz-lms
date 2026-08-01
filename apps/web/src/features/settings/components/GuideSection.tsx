import { useTranslation } from "react-i18next";
import {
  ActivityMenu,
  ArrowRight,
  Book,
  Button,
  Calendar,
  Clipboard,
  Fingerprint,
  Layers,
  QrCode,
  Shield,
  Users,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../auth";
import { SettingsPageSection } from "./shared/SettingsPageSection";

interface GuideEntry {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function GuideTimeline({
  intro,
  entries,
  note,
  action,
}: {
  intro: string;
  entries: GuideEntry[];
  note?: { label: string; text: string };
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/42 shadow-sm">
      <p className="border-b border-border/70 px-5 py-4 text-sm leading-relaxed text-txt-2">
        {intro}
      </p>
      <ol className="divide-y divide-border/70">
        {entries.map((entry, index) => (
          <li key={entry.title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 px-4 py-4">
            <span className="relative grid size-9 place-items-center rounded-lg bg-primary-300/9 text-primary-300">
              {entry.icon}
              <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-primary-300 text-3xs font-bold text-white">
                {index + 1}
              </span>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-txt-1">{entry.title}</div>
              <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">{entry.description}</p>
            </div>
          </li>
        ))}
      </ol>
      {note ? (
        <aside className="border-t border-border/70 bg-tint-peach/50 px-5 py-4">
          <div className="text-2xs font-bold uppercase tracking-[0.12em] text-warn">{note.label}</div>
          <p className="mt-1 text-xs-plus leading-relaxed text-txt-2">{note.text}</p>
        </aside>
      ) : null}
      {action ? (
        <div className="flex justify-end border-t border-border/70 px-4 py-4">
          <Button
            type="button"
            onClick={action.onClick}
            variant="primary"
            iconRight={<ArrowRight size={16} />}
          >
            {action.label}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function GuideSection({ onStartWizard }: { onStartWizard: () => void }) {
  const { user } = useAuth();
  const { t } = useNamespace("settings");
  const { t: tOnboarding } = useTranslation("onboarding");

  let intro = tOnboarding("welcome.description");
  let entries: GuideEntry[] = [
    { icon: <Book size={17} />, title: tOnboarding("welcome.features.subjects"), description: tOnboarding("welcome.features.subjectsDesc") },
    { icon: <Users size={17} />, title: tOnboarding("welcome.features.students"), description: tOnboarding("welcome.features.studentsDesc") },
    { icon: <Calendar size={17} />, title: tOnboarding("welcome.features.sessions"), description: tOnboarding("welcome.features.sessionsDesc") },
    { icon: <QrCode size={17} />, title: tOnboarding("welcome.features.qr"), description: tOnboarding("welcome.features.qrDesc") },
  ];
  let note: { label: string; text: string } | undefined;

  if (user?.role === "super_admin") {
    intro = tOnboarding("adminGuide.intro");
    entries = [
      { icon: <Layers size={17} />, title: tOnboarding("adminGuide.sections.universities.title"), description: tOnboarding("adminGuide.sections.universities.desc") },
      { icon: <Book size={17} />, title: tOnboarding("adminGuide.sections.faculties.title"), description: tOnboarding("adminGuide.sections.faculties.desc") },
      { icon: <Users size={17} />, title: tOnboarding("adminGuide.sections.assistants.title"), description: tOnboarding("adminGuide.sections.assistants.desc") },
      { icon: <ActivityMenu size={17} />, title: tOnboarding("adminGuide.sections.students.title"), description: tOnboarding("adminGuide.sections.students.desc") },
      { icon: <Clipboard size={17} />, title: tOnboarding("adminGuide.sections.managers.title"), description: tOnboarding("adminGuide.sections.managers.desc") },
    ];
    note = { label: tOnboarding("adminGuide.note"), text: tOnboarding("adminGuide.noteText") };
  } else if (user?.role === "faculty_manager") {
    intro = tOnboarding("fmGuide.intro");
    entries = [
      { icon: <Users size={17} />, title: tOnboarding("fmGuide.sections.assistants.title"), description: tOnboarding("fmGuide.sections.assistants.desc") },
      { icon: <ActivityMenu size={17} />, title: tOnboarding("fmGuide.sections.students.title"), description: tOnboarding("fmGuide.sections.students.desc") },
      { icon: <Layers size={17} />, title: tOnboarding("fmGuide.sections.departments.title"), description: tOnboarding("fmGuide.sections.departments.desc") },
      { icon: <Shield size={17} />, title: tOnboarding("fmGuide.sections.security.title"), description: tOnboarding("fmGuide.sections.security.desc") },
      { icon: <Fingerprint size={17} />, title: tOnboarding("fmGuide.sections.settings.title"), description: tOnboarding("fmGuide.sections.settings.desc") },
    ];
    note = { label: tOnboarding("fmGuide.note"), text: tOnboarding("fmGuide.noteText") };
  }

  const canStartWizard = user?.role === "assistant";

  return (
    <div>
      <SettingsPageSection
        title={t("guide.overviewTitle", { defaultValue: t("nav.guide") })}
        description={t("page.descriptions.guide")}
      >
        <GuideTimeline
          intro={intro}
          entries={entries}
          note={note}
          action={canStartWizard ? { label: tOnboarding("welcome.start"), onClick: onStartWizard } : undefined}
        />
      </SettingsPageSection>
    </div>
  );
}
