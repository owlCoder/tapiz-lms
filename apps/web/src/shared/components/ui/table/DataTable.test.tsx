import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { DataTable } from "./DataTable";
import type { Column } from "./types";

interface Person {
  id: string;
  name: string;
  age: number;
}

const people: Person[] = [
  { id: "1", name: "Charlie", age: 30 },
  { id: "2", name: "Alice", age: 42 },
  { id: "3", name: "Bob", age: 25 },
];

const columns: Column<Person>[] = [
  {
    id: "name",
    header: "Name",
    cell: (p) => p.name,
    sortable: true,
    sortAccessor: (p) => p.name,
  },
  {
    id: "age",
    header: "Age",
    cell: (p) => p.age,
    sortable: true,
    sortAccessor: (p) => p.age,
  },
];

function renderTable(props?: Partial<React.ComponentProps<typeof DataTable<Person>>>) {
  return render(
    <DataTable
      data={people}
      columns={columns}
      rowKey={(p) => p.id}
      emptyState="No people"
      {...props}
    />,
  );
}

function bodyRowNames(): string[] {
  const rows = screen.getAllByRole("row");
  // First row is the header row.
  return rows.slice(1).map((row) => within(row).getAllByRole("cell")[0].textContent ?? "");
}

describe("DataTable", () => {
  it("renders a row per data item", () => {
    renderTable();
    expect(screen.getByText("Charlie")).toBeTruthy();
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByText("Bob")).toBeTruthy();
    // 3 data rows + 1 header row
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });

  it("sorts ascending then descending when a sortable header is clicked", () => {
    renderTable();
    const nameHeaderButton = screen.getByRole("button", { name: /Name/ });

    fireEvent.click(nameHeaderButton);
    expect(bodyRowNames()).toEqual(["Alice", "Bob", "Charlie"]);

    fireEvent.click(nameHeaderButton);
    expect(bodyRowNames()).toEqual(["Charlie", "Bob", "Alice"]);
  });

  it("exposes aria-sort on the active sortable header", () => {
    renderTable();
    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    expect(nameHeader.getAttribute("aria-sort")).toBe("none");

    fireEvent.click(within(nameHeader).getByRole("button"));
    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");
  });

  it("shows the empty state when there is no data", () => {
    renderTable({ data: [] });
    expect(screen.getByText("No people")).toBeTruthy();
    expect(screen.queryByText("Charlie")).toBeNull();
  });

  it("renders loading skeleton rows and hides data while loading", () => {
    renderTable({ isLoading: true, loadingRows: 5 });
    expect(screen.queryByText("Charlie")).toBeNull();
    // 5 skeleton rows + 1 header row
    expect(screen.getAllByRole("row")).toHaveLength(6);
  });

  it("calls onRowClick with the clicked row", () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });
    fireEvent.click(screen.getByText("Alice"));
    expect(onRowClick).toHaveBeenCalledWith(people[1]);
  });
});
