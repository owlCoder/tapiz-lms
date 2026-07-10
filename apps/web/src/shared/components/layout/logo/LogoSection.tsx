import { Link } from "react-router-dom";
import { LogoMark } from "@tapizlabs/ui";

declare const __APP_VERSION__: string;

export const LogoSection = () => {
  return (
    <Link to="/login" className="flex items-center gap-2.5 no-underline">
      <LogoMark size={34} bgFill="var(--color-primary-500)" />
      <span className="flex min-w-0 flex-col">
        <span className="font-display text-[15px] font-bold leading-tight tracking-tight text-txt-1">
          Tapiz LMS
        </span>
        <span className="font-mono text-[10px] font-semibold leading-tight text-primary-300">
          v{__APP_VERSION__}
        </span>
      </span>
    </Link>
  );
};
