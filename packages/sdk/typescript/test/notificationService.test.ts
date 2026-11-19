import { afterEach, describe, expect, it, vi } from "vitest";
import { notificationsApi } from "../src/client/notificationsApi";
import { notificationService } from "../src/resources/notifications/notificationService";

describe("notificationService.send", () => {
  afterEach(() => vi.restoreAllMocks());

  it("defaults legacy calls to the GENERAL category required by the generated contract", () => {
    const send = vi.spyOn(notificationsApi, "notificationSend").mockResolvedValue({} as never);

    notificationService.send(7, "Course reminder", 13);

    expect(send).toHaveBeenCalledWith({
      subjectId: 7,
      message: "Course reminder",
      targetStudentId: 13,
      category: "GENERAL",
      target: undefined,
    });
  });
});
