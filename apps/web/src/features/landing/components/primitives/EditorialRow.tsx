import type { CSSProperties } from "react";

/*
 * One annotation block in the Features section's asymmetric composition:
 * a left rust hairline that only lights up while the block is the active
 * (in-view) one, a small "§0N" tag, and body copy that folds the feature
 * name inline (mid-sentence, bold) rather than a heading-above-paragraph
 * unit — deliberately not a repeatable card/icon unit so it reads as
 * continuous marginalia, not a list of equal modules.
 */
export function EditorialRow({
  tag,
  title,
  body,
  isActive,
  rowIndex = 0,
  onActivate,
}: {
  tag: string;
  title: string;
  body: string;
  isActive: boolean;
  rowIndex?: number;
  onActivate: () => void;
}) {
  return (
    <li
      className={`lp-annotation-row${isActive ? " is-active" : ""}`}
      style={{ "--row-index": rowIndex } as CSSProperties}
      data-row-index={rowIndex}
      onMouseEnter={onActivate}
    >
      <span className="lp-annotation-tag" aria-hidden="true">{tag}</span>
      <p>
        <strong>{title}.</strong> {body}
      </p>
    </li>
  );
}
