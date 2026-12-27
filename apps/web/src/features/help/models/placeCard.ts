export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

const gap = 14;
const edge = 12;
const phone = 640;

const within = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));

/**
 * Puts the card beside what it explains without covering it. `null` leaves the card
 * docked in the corner: on a phone, off screen or when no side has room.
 */
export function placeCard(target: Box, card: { width: number; height: number }, view: { width: number; bottom: number }) {
  if (view.width < phone || target.bottom <= 0 || target.top >= view.bottom) return null;
  const left = within(target.left, edge, view.width - card.width - edge);
  const top = within(target.top, edge, view.bottom - card.height - edge);
  if (target.bottom + gap + card.height <= view.bottom - edge) return { top: Math.max(edge, target.bottom + gap), left };
  if (target.top - gap - card.height >= edge) return { top: target.top - gap - card.height, left };
  if (target.right + gap + card.width <= view.width - edge) return { top, left: target.right + gap };
  if (target.left - gap - card.width >= edge) return { top, left: target.left - gap - card.width };
  return null;
}
