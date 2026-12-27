import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { WhatsNewModal } from "./WhatsNewModal";

const state = vi.hoisted(() => ({ intro: vi.fn(), design: vi.fn(), seen: vi.fn(), show: false }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }) }));
vi.mock("../../../pages/public/changelog/useChangelogReleases", () => ({ useChangelogReleases: () => ({ loading: false, releases: [{
  version: "test", date: "2026-11-19", tag: "release", changes: [], highlights: [
    { image: "openSource", titleKey: "intro.title", descriptionKey: "intro.description" },
    { image: "dayView", titleKey: "design.title", descriptionKey: "design.description" },
  ],
}] }) }));
vi.mock("../storage", () => ({ shouldShowWhatsNew: () => state.show, markWhatsNewSeen: state.seen }));
vi.mock("./illustrations/OpenSourceIllustration", () => {
  state.intro(); return { OpenSourceIllustration: () => <svg aria-label="Intro art" /> };
});
vi.mock("./illustrations/DayViewIllustration", () => {
  state.design(); return { DayViewIllustration: () => <svg aria-label="Design art" /> };
});

describe("on-demand What's New illustrations", () => {
  it("loads no SVG while closed, loads the displayed slide, and retains navigation/dismissal", async () => {
    const { rerender } = render(<WhatsNewModal />, { wrapper: MemoryRouter });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.intro).not.toHaveBeenCalled(); expect(state.design).not.toHaveBeenCalled();
    rerender(<WhatsNewModal forceOpen />);
    expect(await screen.findByLabelText("Intro art")).toBeInTheDocument();
    expect(state.intro).toHaveBeenCalledOnce(); expect(state.design).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "misc:whatsNew.next" }));
    expect(await screen.findByLabelText("Design art")).toBeInTheDocument();
    expect(state.design).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "misc:whatsNew.back" }));
    expect(await screen.findByLabelText("Intro art")).toBeInTheDocument();
    expect(state.intro).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "misc:whatsNew.next" }));
    fireEvent.click(await screen.findByRole("button", { name: "misc:whatsNew.dismissButton" }));
    expect(state.seen).toHaveBeenCalledWith("test");
  });
});
