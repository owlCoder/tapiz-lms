import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { scoreSheetService } from "@stative/sdk/score-sheets";
import { subjectService, type SubjectFromTemplatePayload } from "@stative/sdk/subjects";
import { useApiError } from "../../../shared/hooks/useApiError";
import { qk } from "../../../shared/queryKeys";
import type { SheetFull } from "../../../shared/models/SheetFull";
import type { Subject } from "../../../shared/models/Subject";
import { inChunks, mapColumns, pairSheets } from "../models/newYear";

export interface NewYearPlan {
  payload: SubjectFromTemplatePayload;
  studentIds: number[];
  /** The score tables of the year being copied. */
  sources: SheetFull[];
  columnIds: ReadonlySet<number>;
}

export type NewYearStep = "subject" | "students" | "points";

export interface NewYearState {
  status: "idle" | "running" | "done" | "failed";
  step: NewYearStep;
  subject: Subject | null;
  transferred: number;
  error: string;
}

const IDLE: NewYearState = { status: "idle", step: "subject", subject: null, transferred: 0, error: "" };

/**
 * Makes the new year in three steps: the subject, its students, their points. A step that fails can
 * be run again: the subject is not made twice, and the other two only fill in what is missing.
 */
export function useCreateNewYear() {
  const queryClient = useQueryClient();
  const { resolveApiError } = useApiError();
  const [state, setState] = useState<NewYearState>(IDLE);
  const created = useRef<Subject | null>(null);

  const run = async ({ payload, studentIds, sources, columnIds }: NewYearPlan) => {
    let step: NewYearStep = "subject";
    let transferred = 0;
    const enter = (next: NewYearStep) => {
      step = next;
      setState({ status: "running", step, subject: created.current, transferred, error: "" });
    };
    try {
      enter("subject");
      created.current ??= (await subjectService.createFromSubject(payload)).data.subject;
      const subject = created.current;

      // An empty list means "everyone" to the transfer, so it is never sent without students.
      if (studentIds.length > 0) {
        enter("students");
        for (const ids of inChunks(studentIds)) await subjectService.enrollStudentBulk(subject.id, ids);

        enter("points");
        const copies = (await scoreSheetService.list(subject.id)).data;
        const pairs = pairSheets(sources, copies);
        const lost = sources.some((source) => source.columns.some((column) => columnIds.has(column.id))
          && !pairs.some(([paired]) => paired.id === source.id));
        if (lost) throw new Error("A score table with chosen columns was not copied");
        for (const [source, copy] of pairs) {
          await scoreSheetService.importStudents(copy.id);
          const mapping = mapColumns(source, copy, columnIds);
          if (mapping.length === 0) continue;
          transferred += (await scoreSheetService.transfer(source.id, copy.id, mapping, studentIds)).data.transferred;
        }
      }

      setState({ status: "done", step, subject, transferred, error: "" });
    } catch (error) {
      setState({ status: "failed", step, subject: created.current, transferred, error: resolveApiError(error, "") });
    } finally {
      if (created.current) void queryClient.invalidateQueries({ queryKey: qk.subjects() });
    }
  };

  return { state, run };
}
