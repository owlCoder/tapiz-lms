interface SettingsSidebarNavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
}

interface SettingsSidebarNavProps<T extends string> {
  items: SettingsSidebarNavItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
}

export function SettingsSidebarNav<T extends string>({
  items,
  activeId,
  onChange,
}: SettingsSidebarNavProps<T>) {
  return (
    <nav
      className="nav-scroll -mx-4 flex shrink-0 gap-1 overflow-x-auto px-4 mask-[linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)] sm:sticky sm:top-0 sm:mx-0 sm:w-44 sm:flex-col sm:gap-1 sm:self-start sm:overflow-visible sm:px-0 sm:mask-none"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            title={item.label}
            aria-current={active ? "true" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-left text-sm font-medium whitespace-nowrap transition-all duration-150 sm:w-full sm:gap-2.5 sm:rounded-lg ${
              active
                ? "bg-primary-300/12 text-primary-300 ring-1 ring-inset ring-primary-300/30"
                : "text-txt-3 hover:bg-ink-300 hover:text-txt-1"
            }`}
          >
            <span className={`shrink-0 ${active ? "text-primary-300" : "text-txt-4"}`}>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
