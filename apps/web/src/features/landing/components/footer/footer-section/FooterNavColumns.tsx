import { FooterNavLink } from "./FooterNavLink";
import type { FooterNavColumnsProps } from "./types";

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
