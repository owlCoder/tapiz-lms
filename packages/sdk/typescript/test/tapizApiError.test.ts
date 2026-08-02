import { describe, expect, it } from "vitest";
import { TapizApiError, toTapizApiError } from "../src/errors/TapizApiError";

describe("TapizApiError", () => {
  it("preserves the API request id for support lookup", () => {
    const error = toTapizApiError({
      isAxiosError: true,
      response: {
        status: 503,
        data: { code: "SERVICE_UNAVAILABLE", message: "Try again", requestId: "req-123" },
      },
      config: {},
      toJSON: () => ({}),
    });

    expect(error.requestId).toBe("req-123");
    expect(error.details).toMatchObject({ requestId: "req-123" });
  });

  it("keeps existing TapizApiError instances", () => {
    const error = new TapizApiError({ message: "No access", status: 403, code: "FORBIDDEN" });

    expect(toTapizApiError(error)).toBe(error);
    expect(error.status).toBe(403);
    expect(error.code).toBe("FORBIDDEN");
  });

  it("wraps regular errors", () => {
    const error = toTapizApiError(new Error("Boom"));

    expect(error).toBeInstanceOf(TapizApiError);
    expect(error.message).toBe("Boom");
  });
});
