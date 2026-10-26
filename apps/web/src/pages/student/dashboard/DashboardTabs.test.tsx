import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardTabs } from "./DashboardTabs";

const items = ["Prisustvo", "Objave", "Materijali", "Kvizovi", "Praktične aktivnosti", "Forme", "Konsultacije", "Ispiti", "Moj tim", "Plan rada"]
  .map((label, index) => ({ id: String(index), label, icon: null, content: <p>{label} detalji</p> }));
function Workspace() {
  const [activeId, setActiveId] = useState("0");
  return <DashboardTabs items={items} activeId={activeId} onChange={setActiveId} label="Aktivnosti predmeta" />;
}

describe("student workspace navigation", () => {
  it("exposes all destinations and opens attendance directly", () => {
    render(<Workspace />);
    expect(screen.getAllByRole("tab")).toHaveLength(10);
    expect(screen.getAllByRole("tab")[0]).toHaveAccessibleName("Prisustvo");
    expect(screen.getByRole("tab", { name: "Prisustvo" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Prisustvo detalji");
    fireEvent.click(screen.getByRole("tab", { name: "Objave" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Objave detalji");
  });

  it("supports roving keyboard focus, Home/End and arrow navigation", () => {
    render(<Workspace />);
    const first = screen.getByRole("tab", { name: "Prisustvo" });
    first.focus();
    fireEvent.keyDown(first, { key: "End" });
    const last = screen.getByRole("tab", { name: "Plan rada" });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute("tabindex", "0");
    expect(first).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(last, { key: "ArrowRight" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(screen.getByRole("tab", { name: "Objave" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "Home" });
    expect(first).toHaveFocus();
  });
});
