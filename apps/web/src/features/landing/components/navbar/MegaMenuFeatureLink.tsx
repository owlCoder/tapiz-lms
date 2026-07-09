import { Link } from "react-router-dom";
import type { MegaMenuLink } from "../../models/navigation.types";

export function MegaMenuFeatureLink({ link }: { link: MegaMenuLink }) {
  const content = (
    <>
      <span className="lp-mega-link-icon" aria-hidden="true">{link.icon}</span>
      <span className="lp-mega-link-body">
        <strong>{link.title}</strong>
        <small>{link.description}</small>
      </span>
    </>
  );

  if (link.href.startsWith("#") || link.external) {
    return <a href={link.href} className="lp-mega-link">{content}</a>;
  }

  return <Link to={link.href} className="lp-mega-link">{content}</Link>;
}
