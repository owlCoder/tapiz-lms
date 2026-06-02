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

  it("rowActions: renders an extra header cell and an action cell per row", () => {
    renderTable({
      rowActions: (p) => <button type="button">action-{p.id}</button>,
    });
    // Extra <th> has no label — there should be 3 column headers (Name, Age, empty)
    const headers = screen.getAllByRole("columnheader");
    expect(headers).toHaveLength(3);
    // Action button rendered for each row
    expect(screen.getByRole("button", { name: "action-1" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "action-2" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "action-3" })).toBeTruthy();
  });

  it("serverSort: calls onSort with the column id; does not sort internally", () => {
    const onSort = vi.fn();
    renderTable({
      serverSort: { field: "name", dir: "asc", onSort },
    });
    // Click the Name sortable header button
    const nameHeaderButton = screen.getByRole("button", { name: /Name/ });
    fireEvent.click(nameHeaderButton);
    expect(onSort).toHaveBeenCalledWith("name");
    // Data order must be unchanged (Charlie, Alice, Bob — the original order)
    expect(bodyRowNames()).toEqual(["Charlie", "Alice", "Bob"]);
  });

  it("footer: renders below the table", () => {
    renderTable({ footer: <div>my-footer</div> });
    expect(screen.getByText("my-footer")).toBeTruthy();
    // Confirm the table is still present
    expect(screen.getByRole("table")).toBeTruthy();
    // Footer must appear after the table in the DOM
    const container = screen.getByRole("table").closest("div")!;
    const footerEl = screen.getByText("my-footer");
    expect(container.contains(footerEl)).toBe(true);
    // The table element should come before the footer element
    const nodes = Array.from(container.childNodes);
    const tableIndex = nodes.findIndex((n) => n === screen.getByRole("table"));
    const footerIndex = nodes.findIndex((n) => (n as HTMLElement).textContent === "my-footer");
    expect(tableIndex).toBeLessThan(footerIndex);
  });

  it("mobileCard: renders mobile cards and applies hidden md:table class to the table", () => {
    renderTable({
      mobileCard: (p) => <div>card-{p.id}</div>,
    });
    // Cards rendered
    expect(screen.getByText("card-1")).toBeTruthy();
    expect(screen.getByText("card-2")).toBeTruthy();
    expect(screen.getByText("card-3")).toBeTruthy();
    // Table has the responsive class
    const table = screen.getByRole("table");
    expect(table.className).toContain("hidden");
    expect(table.className).toContain("md:table");
  });
});
