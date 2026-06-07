import { Fragment } from "react";
import type { LegalSection } from "./types";

export function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <Fragment key={section.title}>
          <h3 className="font-bold text-txt-1">{section.title}</h3>
          <p>{section.text}</p>
        </Fragment>
      ))}
    </>
  );
}
