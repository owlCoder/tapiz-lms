import React from "react";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

export interface DashboardTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

interface Props {
  items: DashboardTab[];
  activeId: string;
  onChange: (id: string) => void;
}

/** On-theme navigation for the student dashboard sections, using the same segmented-tabs component as the assistant pages. */
export function DashboardTabs({ items, activeId, onChange }: Props) {
  const active = items.find((t) => t.id === activeId);

  return (
    <div className="flex flex-col gap-4">
      <SegmentedTabs
        items={items.map((tab) => ({ id: tab.id, label: tab.label, icon: tab.icon }))}
        activeId={activeId}
        onChange={onChange}
        className="w-full justify-between"
        buttonClassName="min-w-34 flex-1 justify-center"
      />
      <div key={activeId} className="animate-fade-in-up rounded-lg border border-border-hi bg-ink-200">
        {active?.content}
      </div>
    </div>
  );
}
