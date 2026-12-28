import { BRAND } from "./brand";
import { LIGHT } from "./colors";

/**
 * The Tapiz LMS mark (an open book that reads as a check mark), served by the web app.
 *
 * Mail clients drop inline SVG, so it is a PNG. A client that holds remote images back still shows
 * the ink tile from the cell, and the wordmark beside it is text; hence the empty `alt`.
 */
export function emailLogo(): string {
  return `<table role="presentation" width="40" cellspacing="0" cellpadding="0" border="0"><tr><td width="40" height="40" style="width:40px;height:40px;padding:0;font-size:1px;line-height:1px;background:${LIGHT.textPrimary};border-radius:10px;"><img src="${BRAND.logoUrl}" width="40" height="40" alt="" style="display:block;border:0;width:40px;height:40px;border-radius:10px;"></td></tr></table>`;
}
