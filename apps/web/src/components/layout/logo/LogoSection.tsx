import { useTheme } from "../../../hooks/useTheme";
import { Icons } from "../../icons/LayoutIcons";

export const LogoSection = ({ role }: { role?: "student" | "assistant" }) => {
  const { theme } = useTheme();
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-7 h-7 bg-primary-700 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110 cursor-default">
        {Icons.clipboard}
      </div>
      <sup className="font-semibold text-primary-700">BETA</sup>
      <span className="font-semibold text-gray-900 hidden sm:block text-sm tracking-tight">Evidentiraj</span>
      <span
        className={`shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
          theme === "dark" ? "bg-primary-500" : "bg-primary-300"
        } text-primary-700`}
      >
        {role === "assistant" ? "Nastavno Osoblje" : "Student"}
      </span>
    </div>
  );
};