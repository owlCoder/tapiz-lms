import { useTranslation } from "react-i18next";
import { BookOpen, FileText, Rows3, SegmentedTabs, Users, Zap } from "@tapizlabs/ui";
import type { SearchFilter } from "../models/search";

const ICONS = {
  all: <Rows3 size={14} />,
  page: <FileText size={14} />,
  subject: <BookOpen size={14} />,
  student: <Users size={14} />,
  action: <Zap size={14} />,
};

export function SearchFilters({ filters, active, onChange }: { filters: SearchFilter[]; active: SearchFilter; onChange: (filter: SearchFilter) => void }) {
  const { t } = useTranslation("common");
  return (
    <SegmentedTabs
      size="xs"
      items={filters.map((id) => ({ id, icon: ICONS[id], label: t(`commandPalette.filters.${id}`) }))}
      activeId={active}
      onChange={(id) => onChange(id as SearchFilter)}
    />
  );
}
