import { useState } from "react";
import { AttendanceTable } from "../../../attendance/components/attendance/SessionAttendanceTable";
import { buildMockAttendances } from "../../models/mockAttendances";

const PAGE_SIZE = 8;

export function AttendanceDemo() {
  const [attendances, setAttendances] = useState(buildMockAttendances);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(attendances.length / PAGE_SIZE));
  const pageItems = attendances.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <AttendanceTable
      attendances={pageItems}
      onDeleteClick={(att) => setAttendances((prev) => prev.filter((a) => a.id !== att.id))}
      page={page}
      totalPages={totalPages}
      onPageChange={setPage}
      totalItems={attendances.length}
      pageSize={PAGE_SIZE}
    />
  );
}
