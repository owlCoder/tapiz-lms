import { ReactNode } from "react";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  external?: boolean;
  /** The top bar shows only the icon; the label stays as its name and tooltip. */
  iconOnly?: boolean;
  /**
   * Temporarily unavailable: the entry stays visible so the feature is still
   * discoverable, but it is not navigable: the feature is not ready yet.
   */
  disabled?: boolean;
  /**
   * 1-based position in the phone bottom bar. When any item of a role's nav has a slot, the bar
   * shows exactly the slotted items (in slot order, max 4) instead of the first four entries.
   */
  mobileSlot?: number;
  /** Rendered as the raised accent action in the phone bottom bar; use for the single most frequent action. */
  mobileFeatured?: boolean;
  /** Shorter label for the phone bottom bar, where columns are narrow. */
  mobileLabel?: string;
  /** Heading of the column this page sits in, inside its group menu. */
  section?: string;
  /** Unread or waiting count, shown on the row and on its group tab. */
  badge?: number;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: ReactNode;
  items: NavItem[];
}

export type NavEntry =
  | { kind: "item";  item: NavItem }
  | { kind: "group"; group: NavGroup };
