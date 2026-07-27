/**
 * Shared shapes for the one-level-at-a-time file browser used by Tapiz Docs and Tapiz Decks.
 *
 * The browser is deliberately told nothing about documents or decks: each feature maps its own DTOs
 * onto `FinderEntry` and handles the resulting intents. That keeps one interaction model in one
 * place while the two features keep their own services, permissions and DTOs.
 */

export type FinderEntryKind = "subject" | "folder" | "file";

export interface FinderEntry {
  kind: FinderEntryKind;
  id: number;
  name: string;
  /** Folder holding this entry, or null at the subject's own root. Subjects always have null. */
  parentId?: number | null;
  /** Shown as a quiet count on folder and subject rows. */
  childCount?: number;
  /** Optional supporting line under the name (slide count, item count, ...). */
  meta?: string | null;
  /**
   * Pre-formatted "edited <when>" text, appended to the meta line.
   *
   * Formatted by the feature rather than here because the browser has no locale-aware date helper
   * of its own, and the two features already resolve their own i18n namespaces.
   */
  editedLabel?: string | null;
  /** Rendered as a badge; features supply their own access/lease markers. */
  badge?: "canEdit" | "viewOnly" | null;
  /** Neutral qualifier badge next to the name, such as a subject's academic year. */
  subjectMeta?: string | null;
  /** Marks a file someone else is editing right now. */
  busy?: boolean;
  busyLabel?: string | null;
}

export interface FinderLevel {
  subjectId: number;
  subjectName: string;
  /** Short qualifier for the subject row, such as the academic year. */
  subjectMeta?: string | null;
  /** Flat list of every folder and file in the subject; the browser slices it per location. */
  entries: FinderEntry[];
}

export interface FinderLocation {
  subjectId: number;
  /** Folder currently open, or null for the subject's own root. */
  folderId: number | null;
}
