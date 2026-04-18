// App logo and name displayed in the top-left of the header.
import { Icons } from "../../icons/LayoutIcons";

export const LogoSection = ({ role }: { role?: "student" | "assistant" }) => {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-7 h-7 bg-primary-400 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110 cursor-default">
        {Icons.clipboard}
      </div>
      <span className="font-semibold text-gray-900 hidden sm:block text-sm tracking-tight">
        Evidentiraj
      </span>
      <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-200 text-primary-700">
        {role === "assistant" ? "Nastavno Osoblje" : "Student"}
      </span>
    </div>
  );
};
