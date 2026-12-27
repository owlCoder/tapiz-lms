import type { ActionMenuItem } from "@tapizlabs/ui";

export interface LibraryFolder {
  id: number;
  parentId: number | null;
  name: string;
  count: number;
  menuLabel: string;
  actions: ActionMenuItem[];
}
