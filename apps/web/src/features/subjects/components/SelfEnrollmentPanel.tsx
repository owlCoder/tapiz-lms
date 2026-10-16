import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Subject } from "../../../shared/models/Subject";
import { useBrowsableSubjects, useEnrolledSubjects, useSelfEnroll, useSelfUnenroll, useEnrollByCode } from "../hooks/useSubjectQueries";
import { usePlan } from "../../plan/hooks/usePlan";
import { Button, Input, FormError } from "@tapizlabs/ui";
import { ArrowRight, Plus, UserPlus, Check, Key } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

const FREE_PLAN_SUBJECT_LIMIT = 2;

type Tab = "dostupni" | "upisani";

export function SelfEnrollmentPanel() {
  const { t } = useTranslation("subjects");
  const { isStarter } = usePlan();
  const { data: browsable = [], isLoading: loadingBrowsable } = useBrowsableSubjects();
  const { data: enrolled = [], isLoading: loadingEnrolled } = useEnrolledSubjects();
  const selfEnroll = useSelfEnroll();
  const selfUnenroll = useSelfUnenroll();
  const enrollByCode = useEnrollByCode();
  const atEnrollmentLimit = isStarter && enrolled.length >= FREE_PLAN_SUBJECT_LIMIT;
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("dostupni");
  const [codeInput, setCodeInput] = useState("");

  const selfEnrollable = enrolled.filter((s) => s.allowSelfEnrollment);
  const unenrollableOnly = selfEnrollable.filter((s) => !browsable.find((b) => b.id === s.id));
  const hasAnything = browsable.length > 0 || selfEnrollable.length > 0;

  const handleEnrollByCode = async () => {
    if (!codeInput.trim() || atEnrollmentLimit) return;
    try {
      await enrollByCode.mutateAsync(codeInput.trim());
      setCodeInput("");
    } catch { /* error surfaced via enrollByCode.error below */ }
  };

  const codeWidget = (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-1.5 sm:self-end">
        <Key size={12} className="text-primary-300 shrink-0" />
        <span className="text-2xs font-semibold text-txt-3">{t("selfEnrollment.codeTitle")}</span>
      </div>
      <div className="flex gap-2">
        <Input
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
          placeholder={t("selfEnrollment.codePlaceholder")}
          maxLength={12}
          className="h-8 flex-1 py-1 font-mono text-xs uppercase tracking-wider sm:w-36"
        />
        <Button
          variant="primary"
          size="xs"
          loading={enrollByCode.isPending}
          disabled={!codeInput.trim() || atEnrollmentLimit}
          onClick={handleEnrollByCode}
          icon={<Key size={13} />}
          className="h-8 shrink-0"
        >
          {t("selfEnrollment.codeSubmit")}
        </Button>
      </div>
      {enrollByCode.isError && <FormError message={t("selfEnrollment.codeError")} />}
    </div>
  );

  if (!loadingBrowsable && !loadingEnrolled && !hasAnything) {
    return (
      <div className="rounded-xl border border-border/70 bg-ink-200 p-4">
        {codeWidget}
      </div>
    );
  }

  const handleEnroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try { await selfEnroll.mutateAsync(subject.id); }
    finally { setPendingId(null); }
  };

  const handleUnenroll = async (subject: Subject) => {
    setPendingId(subject.id);
    try { await selfUnenroll.mutateAsync(subject.id); }
    finally { setPendingId(null); }
  };

  const isLoading = loadingBrowsable || loadingEnrolled;
  const activeList = activeTab === "dostupni" ? browsable : unenrollableOnly;

  return (
    <div className="rounded-xl border border-border/70 bg-ink-200" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <UserPlus size={14} className="text-primary-300 shrink-0" />
        <h2 className="text-2xs font-semibold text-txt-2">
          {t("selfEnrollment.title")}
        </h2>
      </div>

      <div className="p-4 space-y-4">
        {/* Tabs + join-by-code, side by side on wide screens */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <SegmentedTabs
            activeId={activeTab}
            onChange={setActiveTab}
            items={[
              {
                id: "dostupni",
                label: t("selfEnrollment.tabAvailable"),
                icon: <Plus size={12} />,
                badge: !isLoading ? browsable.length : undefined,
              },
              {
                id: "upisani",
                label: t("selfEnrollment.tabEnrolled"),
                icon: <Check size={12} />,
                badge: !isLoading ? unenrollableOnly.length : undefined,
              },
            ]}
          />
          {codeWidget}
        </div>

        {/* Content */}
          {isLoading ? (
            <PageLoadingState size="compact" />
          ) : activeList.length === 0 ? (
            <EmptyState glyph="people"
              icon={<UserPlus size={22} />}
              message={activeTab === "dostupni" ? t("selfEnrollment.emptyAvailable") : t("selfEnrollment.emptyEnrolled")}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {activeList.map((subject, i) => (
                <SubjectEnrollCard
                  key={subject.id}
                  subject={subject}
                  enrolled={activeTab === "upisani"}
                  loading={pendingId === subject.id}
                  delay={i * 40}
                  disableEnroll={atEnrollmentLimit}
                  onEnroll={() => handleEnroll(subject)}
                  onUnenroll={() => handleUnenroll(subject)}
                />
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

function SubjectEnrollCard({ subject, enrolled, loading, delay, disableEnroll, onEnroll, onUnenroll }: {
  subject: Subject;
  enrolled: boolean;
  loading: boolean;
  delay: number;
  disableEnroll: boolean;
  onEnroll: () => void;
  onUnenroll: () => void;
}) {
  const { t } = useTranslation("subjects");
  return (
    <div
      className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-ink-200 px-3 py-3 transition-colors hover:border-primary-300/25 hover:bg-(--tapiz-selected-soft)"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs-plus font-semibold text-txt-1 truncate leading-snug">{subject.name}</p>
        <span className="text-2xs text-txt-4">{subject.code} · {subject.academicYear}</span>
      </div>

      <Button
        variant={enrolled ? "warning" : "primary"}
        size="xs"
        loading={loading}
        disabled={!enrolled && disableEnroll}
        icon={enrolled ? <ArrowRight size={14} /> : <Plus size={14} />}
        onClick={enrolled ? onUnenroll : onEnroll}
        className="shrink-0"
      >
        {enrolled ? t("selfEnrollment.unenroll") : t("selfEnrollment.enroll")}
      </Button>
    </div>
  );
}
