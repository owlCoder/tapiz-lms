import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import QrConfirmPage from "./QrConfirmPage";

const { qrConfirm } = vi.hoisted(() => ({ qrConfirm: vi.fn(() => Promise.resolve({ ok: true })) }));

vi.mock("@tapizlabs/sdk/auth", () => ({ authService: { qrConfirm } }));
vi.mock("../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));
vi.mock("../../shared/components/ui/PoweredBy", () => ({ PoweredBy: () => null }));

const TOKEN = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("QrConfirmPage", () => {
  it("signs the other device in only after the button is pressed", async () => {
    render(<MemoryRouter initialEntries={[`/qr-confirm?token=${TOKEN}`]}><QrConfirmPage /></MemoryRouter>);

    expect(screen.getByText("login.qr.askTitle")).toBeTruthy();
    expect(qrConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "login.qr.askConfirm" }));

    expect(await screen.findByText("login.qr.confirmSuccess")).toBeTruthy();
    expect(qrConfirm).toHaveBeenCalledExactlyOnceWith(TOKEN);
  });
});
