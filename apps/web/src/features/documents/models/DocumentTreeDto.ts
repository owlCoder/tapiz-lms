import type { FolderNodeDto } from "./DocumentFolderDto";
import type { DocumentNodeDto } from "./DocumentDto";

export interface DocumentTreeBucket {
  folders: FolderNodeDto[];
  documents: DocumentNodeDto[];
}

export interface DocumentTreeDto {
  subjectId: number;
  mine: DocumentTreeBucket;
  shared: DocumentTreeBucket;
}

/**
 * Flattens the API's `mine`/`shared` split into the single per-subject tree the UI now shows.
 *
 * The split stopped being meaningful once every assistant teaching a subject gained the implicit
 * read-only `subject` grant: both buckets describe the same subject, so they are shown as one tree
 * and each row's own `permission` decides what the user may do. The buckets can overlap (a folder
 * can be both owned and shared), hence the dedupe by id, with the `mine` entry winning because its
 * permission is the stronger one.
 */
export function mergeDocumentTreeBuckets(tree: DocumentTreeDto | undefined): DocumentTreeBucket {
  if (!tree) return { folders: [], documents: [] };

  const folders = new Map<number, FolderNodeDto>();
  const documents = new Map<number, DocumentNodeDto>();

  tree.mine.folders.forEach((folder) => folders.set(folder.id, folder));
  tree.shared.folders.forEach((folder) => {
    if (!folders.has(folder.id)) folders.set(folder.id, folder);
  });

  tree.mine.documents.forEach((doc) => documents.set(doc.id, doc));
  tree.shared.documents.forEach((doc) => {
    if (!documents.has(doc.id)) documents.set(doc.id, doc);
  });

  return { folders: [...folders.values()], documents: [...documents.values()] };
}
