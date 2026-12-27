import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { SubjectSections } from "./SubjectSections";

const sections = ["attendance", "announcements", "materials", "quizzes"].map((id) => ({ id, label: id, icon: null }));

describe("student subject sections", () => {
  it("links every part of the subject to its own page", () => {
    render(<MemoryRouter><SubjectSections subjectId={7} sections={sections} label="Sections" /></MemoryRouter>);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "materials" })).toHaveAttribute("href", "/dashboard?subjectId=7&tab=materials");
  });
});
