import { useTranslation } from "react-i18next";
import { Pin, PinOff } from "@tapizlabs/ui";
import { MAX_PINNED_PAGES, usePinnedPages } from "../hooks/usePinnedPages";

/**
 * Pin toggle for a menu entry. It sits beside the link (never inside it) and appears on hover or
 * keyboard focus of the row, which must carry the `group/pin` class.
 */
export function NavPinButton({ to, label, className = "right-1.5" }: { to: string; label: string; /** Horizontal offset matching the row's own inset. */ className?: string }) {
  const { t } = useTranslation("common");
  const { isPinned, toggle, canPinMore } = usePinnedPages();
  const pinned = isPinned(to);
  const blocked = !pinned && !canPinMore;
  const title = blocked
    ? t("nav.pinLimit", { max: MAX_PINNED_PAGES })
    : pinned ? t("nav.unpin", { page: label }) : t("nav.pin", { page: label });

  return (
    <button
      type="button"
      onClick={() => toggle(to)}
      disabled={blocked}
      title={title}
      aria-label={title}
      aria-pressed={pinned}
      className={`absolute top-1/2 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-md text-txt-3 opacity-0 transition-[opacity,background-color,color] duration-150 hover:bg-ink-300/70 hover:text-txt-1 focus-visible:opacity-100 group-hover/pin:opacity-100 disabled:cursor-not-allowed disabled:text-txt-4 ${className}`}
    >
      {pinned ? <PinOff size={14} /> : <Pin size={14} />}
    </button>
  );
}
