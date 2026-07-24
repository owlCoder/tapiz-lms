import type { SheetFull } from "../../../shared/models/SheetFull";

export function buildMockScoreSheet(): SheetFull {
  return {
    id: -1,
    name: "Web Development",
    academicYear: "2025/2026",
    isActive: true,
    isLocked: false,
    createdAt: new Date().toISOString(),
    columns: [
      { id: 1, name: "Midterm", type: "number", formula: null, position: 0, maxPoints: 30, passThreshold: 15, isHidden: false },
      { id: 2, name: "Project", type: "number", formula: null, position: 1, maxPoints: 30, passThreshold: 15, isHidden: false },
      { id: 3, name: "Total", type: "formula", formula: "col1+col2", position: 2, maxPoints: 60, passThreshold: 30, isHidden: false },
    ],
    rows: [
      { id: 101, position: 0, studentId: 1, studentName: "Ana Petrović", indexNumber: "45/2022", transferredFromYear: null, computedCells: { 1: "18", 2: "27", 3: "45" } },
      { id: 102, position: 1, studentId: 2, studentName: "Marko Jovanović", indexNumber: "12/2022", transferredFromYear: null, computedCells: { 1: "15", 2: "24", 3: "39" } },
      { id: 103, position: 2, studentId: 3, studentName: "Nikola Ilić", indexNumber: "78/2022", transferredFromYear: null, computedCells: { 1: "20", 2: "29", 3: "49" } },
      { id: 104, position: 3, studentId: 4, studentName: "Jovana Stojanović", indexNumber: "33/2022", transferredFromYear: null, computedCells: { 1: "11", 2: "18", 3: "29" } },
      { id: 105, position: 4, studentId: 5, studentName: "Stefan Nikolić", indexNumber: "09/2022", transferredFromYear: null, computedCells: { 1: "22", 2: "26", 3: "48" } },
    ],
  };
}
