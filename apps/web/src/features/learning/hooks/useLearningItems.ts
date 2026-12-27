import { useQueries } from "@tanstack/react-query";
import { publishedFlashcardService } from "@tapizlabs/sdk/flashcards";
import { useContentLibrary } from "../../content-library";
import { useFlashcardSets } from "../../flashcards";
import { useEnrolledSubjects } from "../../subjects";
import type { LearningItem } from "../models";

/** The student's own sets, the sets of their teachers and the published collections. */
export function useLearningItems() {
  const own = useFlashcardSets();
  const subjects = useEnrolledSubjects();
  const published = useQueries({
    queries: (subjects.data ?? []).map(({ id }) => ({
      queryKey: ["published-flashcards", "subject", id],
      queryFn: () => publishedFlashcardService.listForSubject(id).then((response) => response.data),
    })),
  });
  const library = useContentLibrary({}, false);

  const items: LearningItem[] = [
    ...(own.data ?? []).map((set): LearningItem => ({ kind: "own", key: `own-${set.id}`, title: set.name, set })),
    ...published.flatMap((query) => query.data ?? []).map((set): LearningItem => ({ kind: "teacher", key: `teacher-${set.id}`, title: set.name, set })),
    ...(library.data ?? []).map((collection): LearningItem => ({ kind: "collection", key: `collection-${collection.id}`, title: collection.title, collection })),
  ];

  return {
    items,
    taxonomies: library.taxonomies.data ?? [],
    isLoading: own.isLoading || subjects.isLoading || library.isLoading || published.some((query) => query.isLoading),
    failed: own.isError || library.isError || published.some((query) => query.isError),
  };
}
