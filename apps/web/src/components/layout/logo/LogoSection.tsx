// App logo and name displayed in the top-left of the header — links to home.
import { Link } from "react-router-dom";
import { LogoMark } from "../../icons";

declare const __APP_VERSION__: string;

export const LogoSection = () => {
  return (
    <Link to={"/login"} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
      <div className="w-7 h-7 bg-primary-700! rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110">
        <LogoMark />
      </div>
      <span className="font-semibold text-gray-900 text-sm tracking-tight">Tapiz</span>
      <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 rounded-md bg-sky-800 text-white">
        {__APP_VERSION__}
      </span>
    </Link>
  );
};