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
      className="sticky -top-5 z-10 -mx-5 -mt-5 shrink-0 bg-ink-200/95 px-5 py-2.5 backdrop-blur-xl sm:static sm:top-auto sm:z-auto sm:mx-0 sm:mt-0 sm:w-auto sm:self-start sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
    >
      <div className="nav-scroll flex gap-1 overflow-x-auto sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-l sm:border-border/50 sm:pl-2">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              title={item.label}
              aria-current={active ? "true" : undefined}
              className={`group relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-left text-[12.5px] font-semibold whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/35 sm:min-h-10 sm:w-full sm:gap-2.5 sm:rounded-lg sm:px-2.5 sm:py-2 sm:before:absolute sm:before:-left-2.5 sm:before:top-2 sm:before:bottom-2 sm:before:w-0.5 sm:before:rounded-full sm:before:transition-colors ${
                active
                  ? "bg-primary-300/12 text-primary-300 sm:before:bg-primary-300"
                  : "text-txt-3 hover:bg-ink-300/45 hover:text-txt-1 sm:before:bg-transparent"
              }`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center transition-colors sm:h-7 sm:w-7 sm:rounded-lg ${active ? "text-primary-300 sm:bg-primary-300/12" : "text-txt-4 sm:bg-transparent sm:group-hover:bg-ink-300/55 sm:group-hover:text-txt-2"}`}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
