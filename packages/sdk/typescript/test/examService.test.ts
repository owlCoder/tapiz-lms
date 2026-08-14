import { afterEach, describe, expect, it, vi } from "vitest";
import apiClient from "../src/client/apiClient";
import { examService } from "../src/resources/exams/examService";

describe("examService paper packages", () => {
  afterEach(() => vi.restoreAllMocks());

  it("creates a paper package through the subject-scoped endpoint", () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { id: 42 } } as never);
    const payload = {
      title: "Midterm",
      bankId: 7,
      variantCount: 3,
      questions: [{ questionId: 10 }, { questionId: 11 }],
    };

    examService.createPaperPackage(12, payload);

    expect(post).toHaveBeenCalledWith("/exams/subjects/12/papers", payload);
  });
});
