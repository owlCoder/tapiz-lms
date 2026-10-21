import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Select } from "@tapizlabs/ui";

// Guards the design-system Select used across the app: an <option> without a value attribute
// takes its text as the value, like a native select (enrollment year pickers rely on this).
describe("design-system Select options without a value", () => {
  it("marks only the chosen year as selected and reports its text as the value", () => {
    const onChange = vi.fn();
    render(
      <Select aria-label="year" value="2024" onChange={onChange}>
        {[2026, 2025, 2024, 2023].map((year) => <option key={year}>{year}</option>)}
      </Select>,
    );
    fireEvent.click(screen.getByRole("combobox", { name: "year" }));
    const selected = screen.getAllByRole("option").filter((o) => o.getAttribute("aria-selected") === "true");
    expect(selected.map((o) => o.textContent)).toEqual(["2024"]);
    fireEvent.click(screen.getByRole("option", { name: "2023" }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ target: expect.objectContaining({ value: "2023" }) }));
  });
});
