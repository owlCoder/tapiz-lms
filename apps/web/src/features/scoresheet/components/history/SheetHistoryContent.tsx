import { useState } from "react";
import { SegmentedTabs } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { SheetFull } from "../../../../shared/models/SheetFull";
import { VersionHistoryContent } from "../VersionHistoryPanel";
import { ScoreChangeList } from "./ScoreChangeList";
import { History, Layers } from "@tapizlabs/ui";

export function SheetHistoryContent({ sheet }: { sheet: SheetFull }) {
  const { t } = useNamespace("scoresheet");
  const [tab, setTab] = useState("changes");

  return (
    <div className="flex flex-col gap-4">
      <SegmentedTabs
        items={[
          { id: "changes", icon: <History size={14} />, label: t("history.tabs.changes") },
          { id: "versions", icon: <Layers size={14} />, label: t("history.tabs.versions") },
        ]}
        activeId={tab}
        onChange={setTab}
      />
      {tab === "changes"
        ? <ScoreChangeList sheetId={sheet.id} />
        : <VersionHistoryContent sheet={sheet} currentSheet={sheet} />}
    </div>
  );
}
