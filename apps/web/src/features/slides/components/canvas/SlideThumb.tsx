import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide } from "../../models";
import { SlideElementView } from "./SlideElementView";

/** The real slide scaled down, so a preview can never drift from what the slide contains. */
export function SlideThumb({ slide, width }: { slide: Slide; width: number }) {
  return (
    <div
      className="pointer-events-none relative origin-top-left"
      style={{
        width: DECK_CANVAS_WIDTH,
        height: DECK_CANVAS_HEIGHT,
        transform: `scale(${width / DECK_CANVAS_WIDTH})`,
        background: slide.background?.type === "color" ? slide.background.color : "#ffffff",
      }}
    >
      {[...slide.elements].sort((a, b) => a.z - b.z).map((element) => (
        <div
          key={element.id}
          className="absolute"
          style={{ left: element.x, top: element.y, width: element.w, height: element.h, transform: `rotate(${element.rotation}deg)`, opacity: element.opacity ?? 1 }}
        >
          <SlideElementView element={element} />
        </div>
      ))}
    </div>
  );
}
