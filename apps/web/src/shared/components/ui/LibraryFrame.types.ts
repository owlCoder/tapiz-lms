import type { ActionMenuItem } from "@stative/ui";

export interface LibraryFolder {
  id: number;
  parentId: number | null;
  name: string;
  count: number;
  menuLabel: string;
  actions: ActionMenuItem[];
}
