import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RollingQRCard } from "./RollingQRCard";
import type { QRGenerateResponse } from "../../../../../shared/models/QRGenerateResponse";

const { rotate } = vi.hoisted(() => ({ rotate: vi.fn() }));
vi.mock("@tapizlabs/sdk/attendance", () => ({ sessionService: { rotate } }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
const initial = (): QRGenerateResponse => ({
  sessionId: 1, sessionNumber: 1, sessionType: "Predavanja", qrDataUrl: "first.png",
  expiresAt: new Date(Date.now() + 600_000).toISOString(), expiresInSeconds: 600, rotateIntervalSeconds: 10,
});

beforeEach(() => { vi.useFakeTimers(); rotate.mockReset(); });
afterEach(() => { vi.useRealTimers(); });

describe("projector QR validity", () => {
  it("rotates on the configured boundary, never early, and allows only one request in flight", async () => {
    let finish!: (result: { data: QRGenerateResponse }) => void;
    rotate.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const first = initial();
    render(<RollingQRCard initial={first} subjectId={1} sessionType="Predavanja" />);
    await act(async () => { vi.advanceTimersByTime(9_000); });
    expect(rotate).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(1_000); });
    expect(rotate).toHaveBeenCalledExactlyOnceWith(1);
    fireEvent.click(screen.getByTitle("qrCard.rotateTitle"));
    await act(async () => { vi.advanceTimersByTime(3_000); });
    expect(rotate).toHaveBeenCalledTimes(1);
    await act(async () => { finish({ data: { ...first, qrDataUrl: "second.png" } }); });
    expect(screen.getByAltText("qrCard.qrAlt")).toHaveAttribute("src", "second.png");
  });

  it("follows a rotated image from another screen without resetting this session's expiry", async () => {
    const first = initial();
    const view = render(<RollingQRCard initial={first} subjectId={1} sessionType="Predavanja" />);
    view.rerender(<RollingQRCard initial={{ ...first, qrDataUrl: "other-screen.png", expiresAt: new Date(Date.now() + 3600_000).toISOString() }} subjectId={1} sessionType="Predavanja" />);
    expect(screen.getByAltText("qrCard.qrAlt")).toHaveAttribute("src", "other-screen.png");
    await act(async () => { vi.advanceTimersByTime(600_000); });
    expect(screen.getByTitle("qrCard.rotateTitle")).toBeDisabled();
    expect(screen.getByText("qrCard.sessionExpired")).toBeVisible();
  });
});
