import { Link } from "react-router-dom";
import type { FooterLinkItem, FooterNavColumnsProps } from "./types";

function FooterNavLink({ link }: { link: FooterLinkItem }) {
  const className = "flex items-center gap-2 text-sm transition-colors duration-150 text-txt-3 hover:text-primary-300";

  if (link.to) {
    return (
      <Link to={link.to} className={className}>
        {link.icon}
        {link.label}
      </Link>
    );
  }

  return (
    <a href={link.href} className={className}>
      {link.icon}
      {link.label}
    </a>
  );
}

export function FooterNavColumns({ columns }: FooterNavColumnsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-10">
      {columns.map((column) => (
        <div key={column.heading}>
          <div className="font-mono text-[10px] font-bold tracking-widest uppercase mb-4 text-txt-4">
            {column.heading}
          </div>
          <ul className="flex flex-col gap-2.5">
            {column.links.map((link) => (
              <li key={link.label}>
                <FooterNavLink link={link} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
