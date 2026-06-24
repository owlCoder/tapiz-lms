// Triggers a browser download of an .ics document via a transient object URL.

const DEFAULT_FILENAME = "tapiz-calendar.ics";

/**
 * Downloads the given iCalendar content as a .ics file.
 * Creates a Blob + object URL, clicks a temporary anchor, then revokes the URL.
 */
export function downloadIcsFile(icsContent: string, filename: string = DEFAULT_FILENAME): void {
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
