// Sidebar and mobile tab navigation inside the Settings dialog.
import { Section } from "../../../types/SettingsDialog";
import { X, Gear } from "../../icons";

interface MobileNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

export function MobileNav({ section, setSection, onClose, nav }: MobileNavProps) {
  return (
    <div className="flex sm:hidden items-center px-1 pt-3 pb-2 overflow-x-auto border-b border-gray-200 bg-gray-100">
      <button
        onClick={onClose}
        className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mr-1 text-gray-500 hover:bg-gray-200 transition-colors"
      >
        <X size={16} />
      </button>
      {nav.map((item) => {
        const active = section === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0
              transition-all duration-150
              ${active
                ? "bg-primary-100 text-primary-700"
                : "bg-transparent text-gray-700 hover:bg-primary-100 "
              }
            `}
          >
            <span className={active ? "text-primary-600" : ""}>
              {item.icon}
            </span>
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

interface DesktopNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

export function DesktopNav({ section, setSection, nav }: DesktopNavProps) {
  return (
    <div className="hidden sm:flex flex-col flex-1 py-4 px-2.5 bg-gray-100">
      <div className="flex items-center gap-2 px-2.5 pb-3 mb-1 border-b border-gray-200">
        <Gear size={16} />
        <span className="text-[11px] font-semibold uppercase tracking-widest">
          Podešavanja
        </span>
      </div>
      <nav className="flex-1 space-y-0.5 pt-2">
        {nav.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`hover:text-primary-600
                w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-left
                transition-all duration-150
                ${active
                  ? "bg-primary-100 text-primary-700"
                  : " hover:bg-gray-50"
                }
              `}
            >
              <span className={active ? "text-primary-600" : ""}>
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
