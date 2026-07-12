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
      className="sticky -top-4 z-10 -mx-4 -mt-4 shrink-0 border-b border-border bg-ink-200 px-4 pt-2 sm:static sm:top-auto sm:z-auto sm:mx-0 sm:mt-0 sm:w-44 sm:self-start sm:border-b-0 sm:bg-transparent sm:px-0 sm:pt-0"
    >
      <div className="nav-scroll flex gap-1 overflow-x-auto mask-[linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)] sm:flex-col sm:gap-1 sm:overflow-visible sm:mask-none">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              title={item.label}
              aria-current={active ? "true" : undefined}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-all duration-150 sm:w-full sm:gap-2.5 sm:rounded-lg sm:border-b-0 sm:py-2 ${
                active
                  ? "border-primary-300 text-primary-300 sm:border-b-0 sm:bg-primary-300/12 sm:ring-1 sm:ring-inset sm:ring-primary-300/30"
                  : "border-transparent text-txt-3 hover:text-txt-1 sm:hover:bg-ink-300"
              }`}
            >
              <span className={`shrink-0 ${active ? "text-primary-300" : "text-txt-4"}`}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
