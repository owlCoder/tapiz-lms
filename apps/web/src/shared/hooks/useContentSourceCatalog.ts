import { useQuery } from "@tanstack/react-query";
import { deckService } from "@tapizlabs/sdk/decks";
import { documentService } from "@tapizlabs/sdk/documents";
import { formService } from "@tapizlabs/sdk/forms";
import { practicalService, quizService } from "@tapizlabs/sdk/knowledge";
import { materialService } from "@tapizlabs/sdk/materials";
import { postService } from "@tapizlabs/sdk/posts";
import { subjectService } from "@tapizlabs/sdk/subjects";

export type ContentSourceKind =
  | "document"
  | "deck"
  | "form"
  | "material"
  | "quiz"
  | "practical_activity"
  | "post";

export interface ContentSourceCatalogItem {
  kind: ContentSourceKind;
  id: number;
  title: string;
  subjectId: number | null;
}

function unique(items: ContentSourceCatalogItem[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.kind}:${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function useAssistantSubjects(enabled = true) {
  return useQuery({
    queryKey: ["content-source-catalog", "subjects", "mine"],
    queryFn: () => subjectService.getMy().then((response) => response.data),
    enabled,
    staleTime: 60_000,
  });
}

export function useManagedSubjects(enabled = true) {
  return useQuery({
    queryKey: ["content-source-catalog", "subjects", "managed"],
    queryFn: () => subjectService.getAll().then((response) => response.data),
    enabled,
    staleTime: 60_000,
  });
}

/** The materials and posts endpoints refuse a larger page. */
const PAGE_LIMIT = 50;
const MAX_PAGES = 10;

async function allPages<T>(
  load: (page: number) => Promise<{ data: { data: T[]; totalPages: number } }>,
): Promise<T[]> {
  const first = await load(1);
  const rows = [...first.data.data];
  for (let page = 2; page <= Math.min(first.data.totalPages, MAX_PAGES); page += 1) {
    rows.push(...(await load(page)).data.data);
  }
  return rows;
}

/**
 * Reads subject content that can be referenced by cross-product features.
 * A failing product endpoint does not make the whole catalog unusable; the remaining products
 * still render and the failed family simply contributes no rows.
 */
export function useContentSourceCatalog(subjectId: number | null) {
  return useQuery({
    queryKey: ["content-source-catalog", subjectId],
    enabled: subjectId !== null,
    staleTime: 30_000,
    queryFn: async (): Promise<ContentSourceCatalogItem[]> => {
      const id = subjectId!;
      const [documents, decks, forms, materials, quizzes, practicals, posts] =
        await Promise.all([
          documentService.tree(id).catch(() => null),
          deckService.tree(id).catch(() => null),
          formService.list().catch(() => null),
          allPages((page) => materialService.listBySubject(id, page, PAGE_LIMIT)).catch(() => null),
          allPages((page) => quizService.list(id, page, PAGE_LIMIT)).catch(() => null),
          practicalService.list(id).catch(() => null),
          allPages((page) => postService.listBySubject(id, page, PAGE_LIMIT)).catch(() => null),
        ]);

      const documentRows = documents
        ? [...documents.data.mine.documents, ...documents.data.shared.documents].map(
            (item) => ({
              kind: "document" as const,
              id: item.id,
              title: item.title,
              subjectId: id,
            }),
          )
        : [];
      const deckRows = decks
        ? [...decks.data.mine.decks, ...decks.data.shared.decks].map((item) => ({
            kind: "deck" as const,
            id: item.id,
            title: item.title,
            subjectId: id,
          }))
        : [];
      const formRows = forms
        ? forms.data
            .filter((item) => item.subjectId === id)
            .map((item) => ({
              kind: "form" as const,
              id: item.id,
              title: item.title,
              subjectId: item.subjectId,
            }))
        : [];
      const materialRows = materials
        ? materials.map((item) => ({
            kind: "material" as const,
            id: item.id,
            title: item.title,
            subjectId: id,
          }))
        : [];
      const quizRows = quizzes
        ? quizzes.map((item) => ({
            kind: "quiz" as const,
            id: item.id,
            title: item.title,
            subjectId: id,
          }))
        : [];
      const practicalRows = practicals
        ? practicals.data.map((item) => ({
            kind: "practical_activity" as const,
            id: item.id,
            title: item.title,
            subjectId: id,
          }))
        : [];
      const postRows = posts
        ? posts.map((item) => ({
            kind: "post" as const,
            id: item.id,
            title: item.title,
            subjectId: id,
          }))
        : [];

      return unique([
        ...documentRows,
        ...deckRows,
        ...formRows,
        ...materialRows,
        ...quizRows,
        ...practicalRows,
        ...postRows,
      ]).sort((a, b) => a.title.localeCompare(b.title));
    },
  });
}
