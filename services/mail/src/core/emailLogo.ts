import { LIGHT } from "./colors";

/**
 * The Tapiz LMS mark (dark tile, six slanted pills, one of them lime) built from table cells.
 *
 * Mail clients are the reason: Gmail and Outlook drop inline SVG, remote images are blocked until
 * the reader allows them, and an inline attachment shows up as a file. Coloured cells render
 * everywhere without a hosted asset. Each pill is two half-segments offset by one step, which keeps
 * the slant of the open book. Outlook ignores the rounding and shows square ends.
 */
const PILL = "#ffffff";
/** Columns: margin, left outer, left inner, spine, right inner, right outer, margin. */
const WIDTHS = [7, 6, 6, 2, 6, 6, 7] as const;

function row(height: number, fills: ReadonlyArray<string | null>, radii: ReadonlyArray<string> = []): string {
  const cells = WIDTHS.map((width, i) => {
    const fill = fills[i];
    const colour = fill ? `background:${fill};` : "";
    const radius = fill && radii[i] ? `border-radius:${radii[i]};` : "";
    return `<td width="${width}" height="${height}" style="width:${width}px;height:${height}px;padding:0;font-size:1px;line-height:${height}px;mso-line-height-rule:exactly;${colour}${radius}">&nbsp;</td>`;
  }).join("");
  return `<tr>${cells}</tr>`;
}

/** One row of the book: a pill on each page, the outer ends one step higher than the inner ends. */
function pills(left: string, right: string): string {
  return (
    row(2, [null, left, null, null, null, right, null], ["", "2px 2px 0 0", "", "", "", "2px 2px 0 0"]) +
    row(2, [null, left, left, null, right, right, null], ["", "0 0 0 2px", "0 2px 0 0", "", "2px 0 0 0", "0 0 2px 0"]) +
    row(2, [null, null, left, null, right, null, null], ["", "", "0 0 2px 2px", "", "0 0 2px 2px"])
  );
}

export function emailLogo(label: string): string {
  const rows = [
    row(9, []),
    pills(PILL, PILL),
    row(2, []),
    pills(PILL, LIGHT.accent),
    row(2, []),
    pills(PILL, PILL),
    row(9, []),
  ].join("");
  return `<table role="img" aria-label="${label}" width="40" cellspacing="0" cellpadding="0" border="0" style="width:40px;border-collapse:separate;border-spacing:0;table-layout:fixed;background:${LIGHT.textPrimary};border-radius:10px;">${rows}</table>`;
}
