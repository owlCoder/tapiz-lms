import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth";
import { getNavForRole } from "../../../config/navConfig";
import { flattenNav } from "../navCatalog";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  dashboardLayoutSchema,
  moveSection,
  resolveSectionOrder,
  resolveShortcutIds,
} from "../dashboardLayout";
import type { DashboardSectionDef, DashboardShortcut } from "../dashboardCustomization.types";
import { useUserPref } from "./useUserPref";

interface Options {
  /** Stable key for this dashboard, e.g. "assistant". */
  id: string;
  sections: DashboardSectionDef[];
  /** Shortcuts the page designs in (actions and featured pages), shown until the user chooses. */
  defaultShortcuts: DashboardShortcut[];
  maxShortcuts: number;
  /** Home route of the role; it is never offered as a shortcut to itself. */
  homeRoute: string;
}

/**
 * Section order and visibility plus the shortcut selection for one dashboard. Every page in the
 * role's menu can become a shortcut, next to the page's own designed shortcuts.
 */
export function useDashboardCustomization({ id, sections, defaultShortcuts, maxShortcuts, homeRoute }: Options) {
  const { t } = useTranslation("common");
  const { user } = useAuth();
  const [layout, setLayout] = useUserPref(`dashboard:${id}`, dashboardLayoutSchema, DEFAULT_DASHBOARD_LAYOUT);

  const shortcutOptions = useMemo<DashboardShortcut[]>(() => {
    const options = [...defaultShortcuts];
    const taken = new Set(options.flatMap((option) => [option.id, option.to].filter(Boolean) as string[]));
    for (const leaf of flattenNav(getNavForRole(user?.role, t))) {
      if (leaf.to === homeRoute || taken.has(leaf.to)) continue;
      options.push({ id: leaf.to, label: leaf.label, meta: leaf.groupLabel, icon: leaf.icon, to: leaf.to });
    }
    return options;
  }, [defaultShortcuts, user?.role, t, homeRoute]);

  const sectionIds = useMemo(() => sections.map((section) => section.id), [sections]);
  const order = useMemo(() => resolveSectionOrder(sectionIds, layout.order), [sectionIds, layout.order]);
  const isHidden = useCallback(
    (sectionId: string) => layout.hidden.includes(sectionId) && !sections.find((s) => s.id === sectionId)?.required,
    [layout.hidden, sections],
  );
  const orderedSections = useMemo(
    () => order.map((sectionId) => sections.find((section) => section.id === sectionId)!).filter(Boolean),
    [order, sections],
  );

  const shortcutIds = useMemo(
    () => resolveShortcutIds(shortcutOptions.map((o) => o.id), defaultShortcuts.map((s) => s.id), layout.shortcuts, maxShortcuts),
    [shortcutOptions, defaultShortcuts, layout.shortcuts, maxShortcuts],
  );
  const shortcuts = useMemo(
    () => shortcutIds.map((shortcutId) => shortcutOptions.find((o) => o.id === shortcutId)!),
    [shortcutIds, shortcutOptions],
  );

  const setSectionHidden = useCallback((sectionId: string, hidden: boolean) => {
    const rest = layout.hidden.filter((h) => h !== sectionId);
    setLayout({ ...layout, hidden: hidden ? [...rest, sectionId] : rest });
  }, [layout, setLayout]);

  const move = useCallback((sectionId: string, direction: -1 | 1) => {
    setLayout({ ...layout, order: moveSection(order, sectionId, direction) });
  }, [layout, order, setLayout]);

  const toggleShortcut = useCallback((shortcutId: string) => {
    const next = shortcutIds.includes(shortcutId)
      ? shortcutIds.filter((s) => s !== shortcutId)
      : shortcutIds.length < maxShortcuts ? [...shortcutIds, shortcutId] : shortcutIds;
    setLayout({ ...layout, shortcuts: next });
  }, [layout, shortcutIds, maxShortcuts, setLayout]);

  const moveShortcut = useCallback((shortcutId: string, direction: -1 | 1) => {
    setLayout({ ...layout, shortcuts: moveSection(shortcutIds, shortcutId, direction) });
  }, [layout, shortcutIds, setLayout]);

  const reset = useCallback(() => setLayout(null), [setLayout]);
  const isCustomized = layout.order.length > 0 || layout.hidden.length > 0 || layout.shortcuts !== null;

  return {
    orderedSections,
    isHidden,
    setSectionHidden,
    move,
    shortcuts,
    shortcutIds,
    shortcutOptions,
    maxShortcuts,
    toggleShortcut,
    moveShortcut,
    reset,
    isCustomized,
  };
}

export type DashboardCustomization = ReturnType<typeof useDashboardCustomization>;
