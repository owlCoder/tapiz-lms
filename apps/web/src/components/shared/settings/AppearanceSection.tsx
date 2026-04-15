import { THEMES } from "../../../constants/SettingsDialog";
import { useTheme } from "../../../hooks/useTheme";
import { Check, Sun, Moon } from "../../icons";
import { SLabel, SDivider } from "./SettingsSection";

export function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <SLabel>Tema aplikacije</SLabel>
      <div className="grid grid-cols-2 gap-2">
        {THEMES.map(t => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`
                relative rounded-xl p-3 text-left transition-all duration-150
                active:scale-[0.98]
                ${
                  active
                    ? "border-2 border-primary-600 bg-primary-50 text-primary-700 ring-1 ring-primary-500/20 shadow-sm"
                    : "border-2 border-gray-200 bg-white text-gray-700 hover:border-primary-400 hover:bg-primary-50/30"
                }
              `}
            >
              <div className="mb-2.5">{t.preview}</div>
              <div className="flex items-center justify-between gap-1">
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      active ? "text-primary-700" : "text-gray-800"
                    }`}
                  >
                    {t.label}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? "text-primary-600" : "text-gray-500"
                    }`}
                  >
                    {t.desc}
                  </div>
                </div>
                <div
                  className={`
                    w-5 h-5 rounded-full flex items-center justify-center shrink-0
                    transition-all duration-150
                    ${
                      active
                        ? "bg-primary-500 opacity-100 scale-100"
                        : "bg-gray-300 opacity-0 scale-50"
                    }
                  `}
                >
                  {active && <Check size={10} className="text-white" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <SDivider />

      <SLabel>Aktivna tema</SLabel>
      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 border border-gray-200 text-gray-800">
        <span className="text-primary-500">
          {theme === "light" ? <Sun size={16} /> : <Moon size={16} />}
        </span>
        <span className="text-sm font-medium text-gray-600">
          {theme === "light" ? "Svetla tema je aktivna" : "Tamna tema je aktivna"}
        </span>
      </div>
    </div>
  );
}