// Settings section with a static role-specific guide overview.
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../features/auth";
import {
  Layers,
  Book,
  Users,
  ActivityMenu,
  Clipboard,
  Shield,
  Fingerprint,
  Calendar,
  QrCode,
} from "@tapizlabs/ui";
import { SettingsCard } from "./shared/SettingsCard";

interface GuideEntry {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

function GuideRow({ icon, title, desc }: GuideEntry) {
  return (
    <div className="flex gap-3 rounded-xl border border-border/55 bg-ink-100/48 p-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
        {icon}
      </div>
      <div>
        <div className="mb-0.5 font-display text-sm font-semibold text-txt-1">{title}</div>
        <div className="text-[13px] leading-relaxed text-txt-3">{desc}</div>
      </div>
    </div>
  );
}

function AdminGuideContent() {
  const { t } = useTranslation("onboarding");
  const sections = [
    { icon: <Layers size={16} />, key: "universities" },
    { icon: <Book size={16} />, key: "faculties" },
    { icon: <Users size={16} />, key: "assistants" },
    { icon: <ActivityMenu size={16} />, key: "students" },
    { icon: <Clipboard size={16} />, key: "managers" },
  ];
  return (
    <>
      <p className="text-[13px] leading-relaxed text-txt-3">{t("adminGuide.intro")}</p>
      {sections.map(({ icon, key }) => (
        <GuideRow
          key={key}
          icon={icon}
          title={t(`adminGuide.sections.${key}.title`)}
          desc={t(`adminGuide.sections.${key}.desc`)}
        />
      ))}
      <div className="rounded-xl border border-signal-400/25 bg-tint-peach p-3.5">
        <div className="mb-1 text-[11px] font-semibold text-warn">{t("adminGuide.note")}</div>
        <p className="text-[12px] leading-relaxed text-txt-3">{t("adminGuide.noteText")}</p>
      </div>
    </>
  );
}

function FMGuideContent() {
  const { t } = useTranslation("onboarding");
  const sections = [
    { icon: <Users size={16} />, key: "assistants" },
    { icon: <ActivityMenu size={16} />, key: "students" },
    { icon: <Layers size={16} />, key: "departments" },
    { icon: <Shield size={16} />, key: "security" },
    { icon: <Fingerprint size={16} />, key: "settings" },
  ];
  return (
    <>
      <p className="text-[13px] leading-relaxed text-txt-3">{t("fmGuide.intro")}</p>
      {sections.map(({ icon, key }) => (
        <GuideRow
          key={key}
          icon={icon}
          title={t(`fmGuide.sections.${key}.title`)}
          desc={t(`fmGuide.sections.${key}.desc`)}
        />
      ))}
      <div className="rounded-xl border border-signal-400/25 bg-tint-peach p-3.5">
        <div className="mb-1 text-[11px] font-semibold text-warn">{t("fmGuide.note")}</div>
        <p className="text-[12px] leading-relaxed text-txt-3">{t("fmGuide.noteText")}</p>
      </div>
    </>
  );
}

function AssistantGuideContent({ onStartWizard }: { onStartWizard: () => void }) {
  const { t } = useTranslation("onboarding");
  const features = [
    { icon: <Book size={16} />, key: "subjects" },
    { icon: <Users size={16} />, key: "students" },
    { icon: <Calendar size={16} />, key: "sessions" },
    { icon: <QrCode size={16} />, key: "qr" },
  ];
  return (
    <>
      <p className="text-[13px] leading-relaxed text-txt-3">{t("welcome.description")}</p>
      {features.map(({ icon, key }) => (
        <GuideRow
          key={key}
          icon={icon}
          title={t(`welcome.features.${key}`)}
          desc={t(`welcome.features.${key}Desc`)}
        />
      ))}
      <button type="button" onClick={onStartWizard} className="btn-secondary w-full text-sm">
        {t("welcome.start")}
      </button>
    </>
  );
}

interface GuideSectionProps {
  onStartWizard: () => void;
}

export function GuideSection({ onStartWizard }: GuideSectionProps) {
  const { user } = useAuth();

  return (
    <div className="space-y-5">
      <SettingsCard>
        <div className="space-y-4">
          {user?.role === "super_admin" && <AdminGuideContent />}
          {user?.role === "faculty_manager" && <FMGuideContent />}
          {user?.role === "assistant" && <AssistantGuideContent onStartWizard={onStartWizard} />}
        </div>
      </SettingsCard>
    </div>
  );
}
