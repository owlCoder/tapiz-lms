// Settings and logout icon buttons shown in the desktop nav header.
import { Icons } from "../../icons/LayoutIcons";

export const DesktopActionButtons = ({ onSettingsClick, onLogout }: { onSettingsClick: () => void; onLogout: () => void }) => {
  const btnBase = [
    "inline-flex items-center gap-1.5",
    "text-sm font-medium px-3 py-1.5 rounded-lg",
    "transition-all duration-150 active:scale-95",
  ].join(" ");

  return (
    <div className="hidden sm:flex items-center gap-1.5">
      <button
        onClick={onSettingsClick}
        title="Podešavanja"
        className={`${btnBase} flex text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors`}
      >
        {Icons.gear}
        <span>Podešavanja</span>
      </button>
      <button
        onClick={onLogout}
        title="Odjava"
        className={`${btnBase} text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent`}
      >
        {Icons.logOut}
        <span>Odjava</span>
      </button>
    </div>
  );
};
