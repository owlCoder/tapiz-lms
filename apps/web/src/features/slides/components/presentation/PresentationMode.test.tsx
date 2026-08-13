import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Slide } from "../../models";
import { PresentationMode } from "./PresentationMode";

vi.mock("../canvas/SlideCanvas", () => ({
  SlideCanvas: () => <div data-testid="slide-canvas" />,
}));

const slides: Slide[] = [
  { id: "slide-1", elements: [] },
  { id: "slide-2", elements: [] },
];

describe("PresentationMode", () => {
  it("renders inside the supplied fullscreen workspace with navigation and progress", () => {
    const fullscreenWorkspace = document.createElement("div");
    document.body.append(fullscreenWorkspace);

    const view = render(
      <PresentationMode
        title="Test deck"
        slides={slides}
        startIndex={0}
        onExit={vi.fn()}
        portalTarget={fullscreenWorkspace}
      />,
    );

    expect(fullscreenWorkspace.querySelector(".slides-player")).not.toBeNull();
    expect(fullscreenWorkspace.querySelector(".slides-player-controls")).not.toBeNull();
    expect(fullscreenWorkspace.querySelectorAll(".slides-player-controls > button")).toHaveLength(6);
    expect(fullscreenWorkspace.querySelector<HTMLElement>(".slides-player-progress > span")?.style.width)
      .toBe("50%");

    view.unmount();
    fullscreenWorkspace.remove();
  });
});
