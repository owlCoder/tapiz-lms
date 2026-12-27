import type { ReactNode } from "react";

export interface DirectoryAction {
  key: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  /** The one thing done most often, drawn as the main button. */
  primary?: boolean;
}

export interface DirectoryPerson {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  active: boolean;
  /** One value for each of the page's columns, in their order. */
  cells: string[];
  /** What the side pane says about the person, beyond name and address. */
  facts: { label: string; value: string }[];
  /** More about the person, shown under the facts. Rendered only for the one in view. */
  extra?: ReactNode;
  actions: DirectoryAction[];
}
