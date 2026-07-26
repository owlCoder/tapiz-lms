import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, SkeletonPageHeader, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";
import { SlidesWorkspace } from "../../../features/slides";
import { AssistantSubjectPicker } from "../../../shared/components/shared/AssistantSubjectPicker";

export default function SlidesPage() {
  const { t } = useTranslation("slides");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const [desktopOnly, setDesktopOnly] = useState(false);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const hasSubjects = useMemo(() => subjects.length > 0, [subjects]);
  const resolvedId = subjectId ?? subjects[0]?.id ?? null;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1279px)");
    const update = () => setDesktopOnly(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <PlanGate feature="decks">
      <div className="flex h-full min-h-0 w-full flex-col gap-5 px-2 py-6">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            icon={<Icon.Presentation size={19} />}
            title={t("page.title")}
            subtitle={t("page.subtitle")}
            action={!desktopOnly && hasSubjects ? (
              <Button
                variant="primary"
                icon={<Icon.Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                {t("list.create")}
              </Button>
            ) : null}
            aside={hasSubjects ? (
              <AssistantSubjectPicker
                subjects={subjects}
                selectedId={resolvedId}
                onSelect={(nextId) => {
                  setSubjectId(nextId);
                  setCreateOpen(false);
                }}
                className="w-full"
              />
            ) : null}
          />
        )}

        {!isLoading && !hasSubjects ? (
          <Surface padding="none" className="overflow-hidden">
            <EmptyState icon={<Icon.Presentation size={24} />} message={t("page.noSubjects")} />
          </Surface>
        ) : null}

        {!isLoading && hasSubjects && !desktopOnly && (
          <div className="flex min-h-0 flex-1">
            <SlidesWorkspace
              key={resolvedId}
              subjectId={resolvedId}
              createOpen={createOpen}
              onCreateOpenChange={setCreateOpen}
            />
          </div>
        )}

        {!isLoading && hasSubjects && desktopOnly && (
          <div className="flex-1 min-h-[28rem] flex items-center justify-center">
            <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-border/60 bg-ink-300/60 px-7 py-9 text-center shadow-sm">
              <Icon.Monitor size={140} className="pointer-events-none absolute -bottom-12 -right-8 rotate-6 text-primary-300 opacity-[0.035]" />
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300">
                <Icon.Monitor size={24} />
              </div>
              <div className="text-xl font-semibold" style={{ color: "var(--color-txt-1)" }}>
                {t("desktopOnly.title")}
              </div>
              <p className="mt-3 text-sm leading-6 text-txt-3">
                {t("desktopOnly.description")}
              </p>
            </div>
          </div>
        )}
      </div>
    </PlanGate>
  );
}
