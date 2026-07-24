import type { TodoSummaryDto } from "../../todos/models/TodoDto";

const ITEMS: { content: string; isDone: boolean; daysAgo: number }[] = [
  { content: "Finish the Web Development lab report", isDone: false, daysAgo: 1 },
  { content: "Read chapter 4 before Thursday's lecture", isDone: false, daysAgo: 2 },
  { content: "Book an office-hours slot with Marko", isDone: false, daysAgo: 3 },
  { content: "Submit the Databases practice quiz", isDone: true, daysAgo: 5 },
  { content: "Download the Algorithms slides", isDone: true, daysAgo: 8 },
];

export function buildMockTodos(): TodoSummaryDto[] {
  const now = Date.now();
  return ITEMS.map((item, index) => ({
    id: index + 1,
    content: item.content,
    is_done: item.isDone,
    position: index,
    createdAt: new Date(now - item.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
  }));
}
