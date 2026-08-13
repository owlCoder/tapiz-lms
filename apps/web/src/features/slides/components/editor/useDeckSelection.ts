import { useCallback, useState } from "react";

/**
 * Owns the editor's mutually exclusive element and slide selections. The raw element setter is
 * returned for internal manager operations such as history pruning and paste; the public manager
 * API still exposes only the same selection callbacks as before.
 */
export function useDeckSelection() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);

  const selectedId = selectedIds.length ? selectedIds[selectedIds.length - 1] : null;

  /** Selecting a single element (or clearing) also leaves slide selection empty. */
  const setSelectedId = useCallback((id: string | null) => {
    setSelectedIds(id ? [id] : []);
    setSelectedSlideIds([]);
  }, []);

  const toggleSelectedId = useCallback((id: string) => {
    setSelectedSlideIds([]);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  /**
   * Replaces the element selection wholesale. Marquee select calls this on every pointer move, so
   * it bails out when the ordered set is unchanged to avoid a render on every frame.
   */
  const selectManyIds = useCallback((ids: string[]) => {
    setSelectedSlideIds((prev) => (prev.length ? [] : prev));
    setSelectedIds((prev) => (
      prev.length === ids.length && prev.every((id, i) => id === ids[i]) ? prev : ids
    ));
  }, []);

  const toggleSelectedSlideId = useCallback((slideId: string) => {
    setSelectedIds([]);
    setSelectedSlideIds((prev) => (
      prev.includes(slideId) ? prev.filter((x) => x !== slideId) : [...prev, slideId]
    ));
  }, []);

  return {
    selectedId,
    selectedIds,
    setSelectedIds,
    selectedSlideIds,
    setSelectedSlideIds,
    setSelectedId,
    toggleSelectedId,
    selectManyIds,
    toggleSelectedSlideId,
  };
}
