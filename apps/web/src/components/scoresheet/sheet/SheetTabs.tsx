// Tab strip for switching between grid and stats views inside SheetContent.
import { Table, BarChart } from "../../icons";

interface SheetTabsProps {
  activeTab: "grid" | "stats";
  onTabChange: (tab: "grid" | "stats") => void;
}

export function SheetTabs({ activeTab, onTabChange }: SheetTabsProps) {
  return (
    <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
      {(["grid", "stats"] as const).map((t) => (
        <button
          key={t}
          onClick={() => onTabChange(t)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          {t === "grid" ? <div className="flex"><Table className="mr-1" />Tabela</div> : <div className="flex"><BarChart className="mr-1" />Statistika</div>}
        </button>
      ))}
    </div>
  );
}
