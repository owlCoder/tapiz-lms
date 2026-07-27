/**
 * Row of a context menu. Shared by the slide sorter's menu and the canvas
 * element menu so both keep the same geometry, hover treatment and shortcut
 * styling — the two drifted apart when each owned a private copy.
 */
export function MenuItem({
  label,
  shortcut,
  icon,
  disabled,
  danger,
  autoFocus,
  onClick,
}: {
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
  autoFocus?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      autoFocus={autoFocus}
      onClick={onClick}
      className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        danger
          ? "text-signal-400 hover:bg-signal-400/8"
          : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {shortcut ? (
        <kbd className="rounded border border-border/60 bg-ink-300/70 px-1.5 py-0.5 font-mono text-3xs text-txt-4">
          {shortcut}
        </kbd>
      ) : null}
    </button>
  );
}
