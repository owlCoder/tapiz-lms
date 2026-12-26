import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SheetFull } from "../../../../shared/models/SheetFull";

let virtualizerOptions: { getScrollElement: () => HTMLDivElement | null } | null = null;

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("../../../../i18n/useNamespace", () => ({
  useNamespace: () => ({ t: (key: string) => key }),
}));
vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: (options: { getScrollElement: () => HTMLDivElement | null }) => {
    virtualizerOptions = options;
    return {
      getVirtualItems: () => [{ index: 0, key: 20, start: 0, end: 41, size: 41, lane: 0 }],
      getTotalSize: () => 41,
      measureElement: vi.fn(),
      scrollToIndex: vi.fn(),
    };
  },
}));

const { SheetGrid } = await import("./SheetGrid");

const sheet: SheetFull = {
  id: 1,
  name: "Midterm",
  academicYear: "2025/26",
  isActive: true,
  isLocked: false,
  createdAt: "2026-08-08T00:00:00.000Z",
  columns: [{
    id: 10,
    name: "Points",
    type: "number",
    formula: null,
    position: 0,
    maxPoints: 10,
    passThreshold: 6,
    isHidden: false,
  }],
  rows: [{
    id: 20,
    position: 0,
    studentId: 30,
    studentName: "Ada Lovelace",
    indexNumber: "2025/1",
    transferredFromYear: null,
    computedCells: { 10: "9" },
  }],
};

describe("SheetGrid", () => {
  it("keeps the virtualizer on the internal flex scroller without a 50vh cap", () => {
    const { container } = render(
      <SheetGrid
        sheet={sheet}
        rows={sheet.rows}
        visibleCols={sheet.columns}
        hiddenCount={0}
        dragOverColId={null}
        onCellSave={vi.fn()}
        onRenameCol={vi.fn()}
        onDeleteCol={vi.fn()}
        onToggleHide={vi.fn()}
        onEditCol={vi.fn()}
        onDragStart={vi.fn()}
        onDragOver={vi.fn()}
        onDrop={vi.fn()}
        onDeleteRow={vi.fn()}
        onRowInfoSave={vi.fn()}
        deleteEnabled={false}
        searchQuery=""
        sortConfig={{ colId: "indexNumber", dir: "asc" }}
        onSort={vi.fn()}
      />,
    );

    const scroller = container.querySelector<HTMLElement>("[data-sheet-grid-scroll='true']");
    expect(scroller).not.toBeNull();
    expect(scroller).toHaveClass("min-h-0", "flex-1", "overflow-auto");
    expect(scroller?.style.maxHeight).toBe("");
    expect(virtualizerOptions?.getScrollElement()).toBe(scroller);
    expect(container.querySelector(".scoresheet-frozen-student")).not.toBeNull();
    expect(container.querySelector(".scoresheet-frozen-index")).not.toBeNull();
  });

  it("marks a clicked score cell as the active grid selection", () => {
    const { container, getByText } = render(
      <SheetGrid
        sheet={sheet}
        rows={sheet.rows}
        visibleCols={sheet.columns}
        hiddenCount={0}
        dragOverColId={null}
        onCellSave={vi.fn()}
        onRenameCol={vi.fn()}
        onDeleteCol={vi.fn()}
        onToggleHide={vi.fn()}
        onEditCol={vi.fn()}
        onDragStart={vi.fn()}
        onDragOver={vi.fn()}
        onDrop={vi.fn()}
        onDeleteRow={vi.fn()}
        onRowInfoSave={vi.fn()}
        deleteEnabled={false}
        searchQuery=""
        sortConfig={{ colId: "indexNumber", dir: "asc" }}
        onSort={vi.fn()}
      />,
    );

    const scoreCell = getByText("9", { ignore: "tfoot *" }).closest("td");
    expect(scoreCell).not.toBeNull();
    fireEvent.click(scoreCell!);

    expect(scoreCell).toHaveAttribute("data-selected", "true");
    expect(container.querySelectorAll("td[data-selected='true']")).toHaveLength(1);
  });

  it("keeps an edited row in place until sorting is explicitly applied again", () => {
    const secondRow: SheetFull["rows"][number] = {
      ...sheet.rows[0],
      id: 21,
      studentId: 31,
      studentName: "Grace Hopper",
      indexNumber: "2025/2",
      computedCells: { 10: "3" },
    };
    const twoRowSheet = { ...sheet, rows: [sheet.rows[0], secondRow] };
    const commonProps = {
      sheet: twoRowSheet,
      visibleCols: sheet.columns,
      hiddenCount: 0,
      dragOverColId: null,
      onCellSave: vi.fn(),
      onRenameCol: vi.fn(),
      onDeleteCol: vi.fn(),
      onToggleHide: vi.fn(),
      onEditCol: vi.fn(),
      onDragStart: vi.fn(),
      onDragOver: vi.fn(),
      onDrop: vi.fn(),
      onDeleteRow: vi.fn(),
      onRowInfoSave: vi.fn(),
      deleteEnabled: false,
      searchQuery: "",
      sortConfig: { colId: 10, dir: "asc" as const },
      onSort: vi.fn(),
    };
    const { container, getByDisplayValue, getByText, rerender } = render(
      <SheetGrid {...commonProps} rows={twoRowSheet.rows} />,
    );

    fireEvent.doubleClick(getByText("9", { ignore: "tfoot *" }).closest("td")!);
    fireEvent.change(getByDisplayValue("9"), { target: { value: "1" } });
    fireEvent.blur(getByDisplayValue("1"));
    rerender(<SheetGrid {...commonProps} rows={[secondRow, sheet.rows[0]]} />);

    expect(container.querySelector("tbody .scoresheet-frozen-student")).toHaveTextContent("Ada Lovelace");
  });
});
