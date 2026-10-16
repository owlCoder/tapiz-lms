import * as Icon from "@tapizlabs/ui";

/**
 * Icon and tint for one finder row.
 *
 * Folders and files are told apart by colour as well as glyph: at a glance in a long list the tint
 * carries further than the glyph shape does. Files stay neutral so a folder full of them does not
 * turn into a wall of colour, while containers take the accent because they are what you scan for
 * when navigating.
 */
export function finderEntryIcon(
  kind: "subject" | "folder" | "file",
  size = 16,
  /** Glyph for file rows, so each feature can show its own document type. Defaults to a text file. */
  fileIcon?: "text" | "presentation",
) {
  if (kind === "file") {
    return fileIcon === "presentation"
      ? <Icon.Presentation size={size} />
      : <Icon.FileText size={size} />;
  }
  // Subjects are the top level of the same containment model as folders, so they take the folder
  // glyph too: one shape for "something you open", with the tint carrying the rest.
  return <Icon.Folder size={size} />;
}

export const finderIconTone = (kind: "subject" | "folder" | "file"): string =>
  kind === "file"
    ? "bg-ink-100/70 text-txt-3"
    : kind === "subject"
      ? "bg-(--tapiz-bg-surface-muted) text-txt-2"
      : "bg-(--tapiz-bg-surface-muted) text-txt-2";
