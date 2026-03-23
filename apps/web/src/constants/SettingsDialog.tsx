import { Section } from "../types/SettingsDialog";
import * as Icon from "../components/icons";

export const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Izgled", icon: <Icon.Brush /> },
  { id: "account", label: "Nalog", icon: <Icon.User /> },
  { id: "about", label: "O aplikaciji", icon: <Icon.Info /> },
];

export const THEMES = [
    { id: "light" as const, label: "Svetla", desc: "Podrazumevano", icon: <Icon.Sun />,
      preview: (
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }} className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1.5 items-center"><div style={{ background: "#175e8d" }} className="w-3 h-3 rounded-sm shrink-0"/><div style={{ background: "#e5e7eb" }} className="h-1.5 w-10 rounded"/></div>
          <div style={{ background: "#e5e7eb" }} className="h-1.5 w-14 rounded"/>
          <div style={{ background: "#f3f4f6", border: "1px solid #e5e7eb" }} className="h-4 rounded mt-auto w-full"/>
        </div>
      ),
    },
    { id: "dark" as const, label: "Tamna", desc: "Tamni režim rada", icon: <Icon.Moon />,
      preview: (
        <div style={{ background: "#111827", border: "1px solid #374151" }} className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1.5 items-center"><div style={{ background: "#3b82f6" }} className="w-3 h-3 rounded-sm shrink-0"/><div style={{ background: "#374151" }} className="h-1.5 w-10 rounded"/></div>
          <div style={{ background: "#374151" }} className="h-1.5 w-14 rounded"/>
          <div style={{ background: "#1f2937", border: "1px solid #374151" }} className="h-4 rounded mt-auto w-full"/>
        </div>
      ),
    },
  ];

export const TITLES: Record<Section, { label: string; icon: React.ReactNode }> = {
  appearance: { label: "Izgled", icon: <Icon.Brush /> },
  account: { label: "Nalog", icon: <Icon.User /> },
  about: { label: "O aplikaciji", icon: <Icon.Info /> },
};