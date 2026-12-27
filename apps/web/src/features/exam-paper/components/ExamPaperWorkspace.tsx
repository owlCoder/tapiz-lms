import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, Lock, Plus, StatusBadge } from "@tapizlabs/ui";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useExamPaperPackages } from "../hooks/useExamPaper";
import { ExamPaperBuilder } from "./ExamPaperBuilder";
import { ExamPaperDetail } from "./ExamPaperDetail";

/** The saved exam packages of a subject, and the way to assemble a new one. */
export function ExamPaperWorkspace({ subjectId }: { subjectId: number }) {
  const { t } = useTranslation("subjects");
  const { data: packages = [], isLoading } = useExamPaperPackages(subjectId);
  const [building, setBuilding] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // On a wide screen the newest package is open from the start.
  const shown = packages.find((paper) => paper.id === selectedId) ?? packages[0] ?? null;

  if (building) {
    return (
      <ExamPaperBuilder
        subjectId={subjectId}
        onClose={() => setBuilding(false)}
        onCreated={(packageId) => { setSelectedId(packageId); setBuilding(false); }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("exams.tabs.assembly")}>
        <Button icon={<Plus size={15} />} onClick={() => setBuilding(true)}>{t("exams.paper.new")}</Button>
      </ScreenTitle>

      {isLoading ? <PageLoadingState /> : !shown ? (
        <EmptyState icon={<Lock />} title={t("exams.paper.emptyPackages")} description={t("exams.paper.subtitle")} />
      ) : (
        <ListDetail
          chosen={selectedId !== null}
          list={(
            <SelectList
              items={packages.map((paper) => ({
                id: paper.id,
                title: paper.title,
                meta: t("exams.paper.packageMeta", { questionCount: paper.questionCount, variantCount: paper.variantCount }),
                badge: paper.status === "finalized" ? <StatusBadge variant="success" label={t("exams.paper.finalized")} /> : undefined,
              }))}
              selectedId={shown.id}
              onSelect={setSelectedId}
            />
          )}
          detail={<ExamPaperDetail key={shown.id} subjectId={subjectId} packageId={shown.id} title={shown.title} onBack={() => setSelectedId(null)} />}
        />
      )}
    </div>
  );
}
