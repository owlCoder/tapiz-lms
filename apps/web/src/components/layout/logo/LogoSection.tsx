// App logo and name displayed in the top-left of the header.
import { LogoMark } from "../../icons";

export const LogoSection = () => {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-7 h-7 bg-primary-400 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110 cursor-default">
         <LogoMark />
      </div>
      <span className="font-semibold text-gray-900 text-sm tracking-tight">
        Tapiz
      </span>
    </div>
  );
};
