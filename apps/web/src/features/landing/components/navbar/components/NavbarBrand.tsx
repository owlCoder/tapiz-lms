import { Link } from "react-router-dom";
import { LogoMark } from "../../../../../shared/components/icons";

export function NavbarBrand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5">
      <LogoMark size={28} className="light-logo bg-primary-900" />
      <span className="font-display text-base font-bold tracking-tight text-txt-1">Tapiz LMS</span>
    </Link>
  );
}
