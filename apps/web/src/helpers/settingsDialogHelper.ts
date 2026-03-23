export function hoverBtn(el: HTMLElement, bg: string, c?: string) {
  el.style.background = bg;
  if (c) el.style.color = c;
}

export function leaveBtn(el: HTMLElement, c?: string) {
  el.style.background = "transparent";
  if (c) el.style.color = c;
}

export const formatDate = (iso: string | null): string => {
  if (!iso) return "Nikada";
  return new Date(iso).toLocaleString("sr-RS", { 
    day: "2-digit", month: "2-digit", year: "numeric", 
    hour: "2-digit", minute: "2-digit" 
  });
};