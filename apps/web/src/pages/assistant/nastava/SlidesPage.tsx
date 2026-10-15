import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, InfoBanner, Surface } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";
import { SlidesWorkspace } from "../../../features/slides";
import "../../../features/slides/styles/slides.css";

export default function SlidesPage() {
  const { t } = useTranslation("slides");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const [createOpen, setCreateOpen] = useState(false);
  const subjects = useMemo(
    () => rawSubjects
      .filter((s) => s.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  const hasSubjects = subjects.length > 0;

  return (
    <PlanGate feature="decks" header={{ icon: <Icon.Presentation size={19} />, title: t("page.title"), subtitle: t("page.subtitle") }}>
      <div className="slides-page flex h-full min-h-0 w-full flex-col gap-5 px-2 py-6">
        {isLoading ? (
          <PageLoadingState />
        ) : (
          <PageHeader
            icon={<Icon.Presentation size={19} />}
            title={t("page.title")}
            subtitle={t("page.subtitle")}
            action={hasSubjects ? (
              <Button
                variant="primary"
                icon={<Icon.Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                {t("list.create")}
              </Button>
            ) : null}
            aside={<InfoBanner text={t("page.info")} />}
          />
        )}

        {!isLoading && !hasSubjects ? (
          <Surface padding="none" className="overflow-hidden">
            <EmptyState glyph="media" icon={<Icon.Presentation size={24} />} message={t("page.noSubjects")} />
          </Surface>
        ) : null}

        {!isLoading && hasSubjects && (
          <div className="flex min-h-0 flex-1">
            <SlidesWorkspace
              subjects={subjects}
              createOpen={createOpen}
              onCreateOpenChange={setCreateOpen}
            />
          </div>
        )}
      </div>
    </PlanGate>
  );
}
