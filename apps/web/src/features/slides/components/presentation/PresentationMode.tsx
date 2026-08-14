import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide } from "../../models";
import { SlideCanvas } from "../canvas/SlideCanvas";
import { SlideElementView } from "../canvas/SlideElementView";

interface PresentationModeProps {
  title: string;
  slides: Slide[];
  startIndex: number;
  onExit: () => void;
  portalTarget?: HTMLElement | null;
}

const THUMB_WIDTH = 240;
const THUMB_SCALE = THUMB_WIDTH / DECK_CANVAS_WIDTH;

function PlayerThumbnail({ slide }: { slide: Slide }) {
  return (
    <div
      className="relative origin-top-left"
      style={{
        width: DECK_CANVAS_WIDTH,
        height: DECK_CANVAS_HEIGHT,
        transform: `scale(${THUMB_SCALE})`,
        background: slide.background?.type === "color" ? slide.background.color : "#fff",
      }}
    >
      {[...slide.elements].sort((a, b) => a.z - b.z).map((element) => (
        <div
          key={element.id}
          className="absolute"
          style={{
            left: element.x,
            top: element.y,
            width: element.w,
            height: element.h,
            transform: `rotate(${element.rotation}deg)`,
            opacity: element.opacity ?? 1,
            filter: element.shadow
              ? `drop-shadow(${element.shadow.offsetX}px ${element.shadow.offsetY}px ${element.shadow.blur}px ${element.shadow.color})`
              : undefined,
          }}
        >
          <SlideElementView element={element} />
        </div>
      ))}
    </div>
  );
}

/**
 * Presentation player with the same authored canvas as the editor, plus an unobtrusive
 * projector HUD, slide overview, notes and keyboard/touch navigation.
 */
export function PresentationMode({
  title,
  slides,
  startIndex,
  onExit,
  portalTarget,
}: PresentationModeProps) {
  const { t } = useTranslation("slides");
  const [index, setIndex] = useState(startIndex);
  const [showNotes, setShowNotes] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [topbarVisible, setTopbarVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [idle, setIdle] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const topbarHideTimerRef = useRef<number | null>(null);
  const controlsHideTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<number | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const wasFullscreenRef = useRef(Boolean(document.fullscreenElement));

  const go = useCallback((nextIndex: number) => {
    setIndex(Math.max(0, Math.min(nextIndex, slides.length - 1)));
  }, [slides.length]);
  const next = useCallback(() => setIndex((current) => Math.min(current + 1, slides.length - 1)), [slides.length]);
  const prev = useCallback(() => setIndex((current) => Math.max(current - 1, 0)), []);
  const exitPlayer = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(onExit);
      return;
    }
    onExit();
  }, [onExit]);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    void playerRef.current?.requestFullscreen().catch(() => {});
  }, []);

  const showTopbar = useCallback(() => {
    setTopbarVisible(true);
    if (topbarHideTimerRef.current !== null) window.clearTimeout(topbarHideTimerRef.current);
  }, []);
  const scheduleTopbarHide = useCallback(() => {
    if (topbarHideTimerRef.current !== null) window.clearTimeout(topbarHideTimerRef.current);
    topbarHideTimerRef.current = window.setTimeout(() => setTopbarVisible(false), 5000);
  }, []);
  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (controlsHideTimerRef.current !== null) window.clearTimeout(controlsHideTimerRef.current);
  }, []);
  const scheduleControlsHide = useCallback(() => {
    if (controlsHideTimerRef.current !== null) window.clearTimeout(controlsHideTimerRef.current);
    controlsHideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 5000);
  }, []);

  useEffect(() => {
    scheduleTopbarHide();
    scheduleControlsHide();
  }, [scheduleControlsHide, scheduleTopbarHide]);

  const moveCustomCursor = useCallback((
    event: ReactPointerEvent<HTMLButtonElement>,
    direction: "prev" | "next",
  ) => {
    const cursor = cursorRef.current;
    if (!cursor || event.pointerType === "touch" || idle) return;
    cursor.dataset.direction = direction;
    cursor.style.opacity = "1";
    cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
  }, [idle]);

  const hideCustomCursor = useCallback(() => {
    if (cursorRef.current) cursorRef.current.style.opacity = "0";
  }, []);

  useEffect(() => {
    return () => {
      if (topbarHideTimerRef.current !== null) window.clearTimeout(topbarHideTimerRef.current);
      if (controlsHideTimerRef.current !== null) window.clearTimeout(controlsHideTimerRef.current);
    };
  }, []);

  // Lock the document while presenting so no page scrollbar shows behind the
  // player (it is portalled onto <body>, which keeps its own scroll otherwise).
  useEffect(() => {
    document.documentElement.classList.add("slides-player-open");
    return () => document.documentElement.classList.remove("slides-player-open");
  }, []);

  /*
   * Hide the pointer, the prev/next arrow cursor and the edge hotspots after a
   * few idle seconds, the way a projector player should look while the speaker
   * is talking. Any pointer movement brings them straight back.
   */
  useEffect(() => {
    const wake = () => {
      setIdle(false);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => setIdle(true), 2600);
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const fullscreen = Boolean(document.fullscreenElement);
      setIsFullscreen(fullscreen);
      if (wasFullscreenRef.current && !fullscreen) onExit();
      wasFullscreenRef.current = fullscreen;
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, [onExit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (showOverview) {
        if (event.key === "Escape") setShowOverview(false);
        return;
      }
      if (event.key === "ArrowRight" || event.key === " " || event.key === "Spacebar" || event.key === "PageDown") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        prev();
      } else if (event.key === "Escape") {
        exitPlayer();
      } else if (event.key === "Home") {
        go(0);
      } else if (event.key === "End") {
        go(slides.length - 1);
      } else if (event.key.toLowerCase() === "n") {
        setShowNotes((value) => !value);
      } else if (event.key.toLowerCase() === "o" || event.key.toLowerCase() === "g") {
        setShowOverview(true);
      } else if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exitPlayer, go, next, prev, showOverview, slides.length, toggleFullscreen]);

  const slide = slides[index] ?? null;
  const progress = slides.length > 0 ? ((index + 1) / slides.length) * 100 : 0;

  return createPortal(
    <div
      ref={playerRef}
      className={`slides-player fixed inset-0 z-9998 flex flex-col overflow-hidden${idle ? " is-idle" : ""}`}
      style={{
        background: slide?.background?.type === "color"
          ? slide.background.color
          : "var(--slides-player-bg)",
      }}
      onTouchStart={(event) => {
        touchStartRef.current = event.touches[0]?.clientX ?? null;
        const y = event.touches[0]?.clientY ?? window.innerHeight / 2;
        if (y <= 88) showTopbar();
        if (y >= window.innerHeight - 96) showControls();
      }}
      onTouchEnd={(event) => {
        const start = touchStartRef.current;
        if (start === null) return;
        const finish = event.changedTouches[0]?.clientX ?? start;
        if (Math.abs(finish - start) > 60) {
          if (finish < start) next();
          else prev();
        }
        touchStartRef.current = null;
      }}
    >
      <div
        className="slides-player-top-hotspot"
        onPointerEnter={showTopbar}
        onPointerLeave={scheduleTopbarHide}
        aria-hidden="true"
      />
      <div
        className={`slides-player-topbar ${topbarVisible ? "is-visible" : ""}`}
        onPointerEnter={showTopbar}
        onPointerLeave={scheduleTopbarHide}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="slides-player-brand">
            <Icon.Presentation size={17} />
          </span>
          <div className="min-w-0">
            <strong className="slides-player-title">{title}</strong>
            <span className="slides-player-subtitle">{t("present.liveLabel", { count: slides.length })}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={exitPlayer}
          title={t("present.exit")}
          className="slides-player-icon-button"
        >
          <Icon.X size={17} />
        </button>
      </div>

      <div className="slides-player-viewport">
        <span className="sr-only" aria-live="polite">
          {index + 1} / {slides.length}
        </span>
        <div key={slide?.id ?? index} className="slides-player-stage">
          <SlideCanvas
            slide={slide}
            selectedId={null}
            editable={false}
            presenting
            onSelect={() => {}}
            onChange={() => {}}
            onCommit={() => {}}
          />
        </div>

        <button
          type="button"
          aria-label={t("present.prev")}
          onClick={prev}
          disabled={index === 0}
          onPointerMove={(event) => moveCustomCursor(event, "prev")}
          onPointerLeave={hideCustomCursor}
          className="slides-player-nav-zone absolute inset-y-[12%] left-0 z-3 w-[14%] disabled:pointer-events-none"
        />
        <button
          type="button"
          aria-label={t("present.next")}
          onClick={next}
          disabled={index === slides.length - 1}
          onPointerMove={(event) => moveCustomCursor(event, "next")}
          onPointerLeave={hideCustomCursor}
          className="slides-player-nav-zone absolute inset-y-[12%] right-0 z-3 w-[14%] disabled:pointer-events-none"
        />
      </div>

      <div ref={cursorRef} className="slides-player-custom-cursor" data-direction="next" aria-hidden="true" />

      {showNotes && slide?.notes ? (
        <aside className="slides-player-notes">
          <span>{t("present.notes")}</span>
          <p>{slide.notes}</p>
        </aside>
      ) : null}

      <div
        className="slides-player-controls-hotspot"
        onPointerEnter={showControls}
        onPointerLeave={scheduleControlsHide}
        aria-hidden="true"
      />
      <nav
        aria-label={t("present.controls")}
        className={`slides-player-controls ${controlsVisible ? "is-visible" : ""}`}
        onPointerEnter={showControls}
        onPointerLeave={scheduleControlsHide}
      >
        <button type="button" onClick={prev} disabled={index === 0} title={t("present.prev")}>
          <Icon.ChevronLeft size={17} />
        </button>
        <button
          type="button"
          onClick={() => setShowOverview(true)}
          title={t("present.overview")}
          className="slides-player-counter"
        >
          <strong>{String(index + 1).padStart(2, "0")}</strong>
          <span>/ {String(slides.length).padStart(2, "0")}</span>
        </button>
        <button type="button" onClick={next} disabled={index === slides.length - 1} title={t("present.next")}>
          <Icon.ChevronRight size={17} />
        </button>
        <span className="slides-player-controls-separator" />
        <button type="button" onClick={() => setShowOverview(true)} title={t("present.overview")}>
          <Icon.Grid size={16} />
        </button>
        <button
          type="button"
          onClick={() => setShowNotes((value) => !value)}
          title={t("present.notes")}
          className={showNotes ? "is-active" : ""}
        >
          <Icon.FileText size={16} />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? t("present.exitFullscreen") : t("present.fullscreen")}
          className={isFullscreen ? "is-active" : ""}
        >
          <Icon.Projector size={16} />
        </button>
        <span className="slides-player-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </span>
      </nav>

      {showOverview ? (
        <div className="slides-player-overview" role="dialog" aria-modal="true" aria-label={t("present.overview")}>
          <div className="mx-auto flex w-full max-w-370 items-center justify-between">
            <div>
              <span className="text-2xs font-bold uppercase tracking-[0.16em] text-primary-300">
                Tapiz Decks
              </span>
              <h2 className="slides-player-overview-title">{t("present.overview")}</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowOverview(false)}
              className="slides-player-icon-button h-10 w-10"
            >
              <Icon.X size={18} />
            </button>
          </div>
          <div className="slides-player-overview-grid">
            {slides.map((item, itemIndex) => (
              <button
                key={`${item.id}-${itemIndex}`}
                type="button"
                onClick={() => {
                  go(itemIndex);
                  setShowOverview(false);
                }}
                className={itemIndex === index ? "is-active" : ""}
              >
                <span className="slides-player-overview-thumb">
                  <PlayerThumbnail slide={item} />
                </span>
                <span className="slides-player-overview-number">
                  {String(itemIndex + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>,
    portalTarget ?? document.body,
  );
}
