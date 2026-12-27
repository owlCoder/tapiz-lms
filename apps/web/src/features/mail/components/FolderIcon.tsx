import { ExternalLink, FileText, Folder, Mail, Trash, X } from "@tapizlabs/ui";

/** The icon of a mail folder, told by its server path. */
export function FolderIcon({ path, size = 15 }: { path: string; size?: number }) {
  const normalized = path.toLowerCase();
  if (normalized.includes("inbox")) return <Mail size={size} />;
  if (normalized.includes("sent")) return <ExternalLink size={size} />;
  if (normalized.includes("trash") || normalized.includes("deleted")) return <Trash size={size} />;
  if (normalized.includes("draft")) return <FileText size={size} />;
  if (normalized.includes("spam") || normalized.includes("junk")) return <X size={size} />;
  return <Folder size={size} />;
}
