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
      className="sticky -top-5 z-10 -mx-5 -mt-5 shrink-0 border-b border-border/60 bg-ink-200/95 px-5 py-3 backdrop-blur-xl sm:static sm:top-auto sm:z-auto sm:mx-0 sm:mt-0 sm:w-auto sm:self-start sm:border-b-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
    >
      <div className="nav-scroll flex gap-1.5 overflow-x-auto sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-l sm:border-border/50 sm:pl-2">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              title={item.label}
              aria-current={active ? "true" : undefined}
              className={`group relative flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold whitespace-nowrap transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/35 sm:w-full sm:gap-2.5 sm:rounded-lg sm:px-2.5 sm:before:absolute sm:before:-left-[0.625rem] sm:before:top-2 sm:before:bottom-2 sm:before:w-0.5 sm:before:rounded-full sm:before:transition-colors ${
                active
                  ? "border-primary-300/12 bg-primary-300/8 text-primary-300 sm:before:bg-primary-300"
                  : "border-transparent text-txt-3 hover:bg-ink-300/45 hover:text-txt-1 sm:before:bg-transparent"
              }`}
            >
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors ${active ? "bg-primary-300/12 text-primary-300" : "bg-transparent text-txt-4 group-hover:bg-ink-300/55 group-hover:text-txt-2"}`}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
