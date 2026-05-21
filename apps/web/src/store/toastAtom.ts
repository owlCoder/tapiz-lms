import { atom } from "jotai";

export interface ToastState {
  message: string;
  ok: boolean;
  durationMs: number;
}

export const toastAtom = atom<ToastState | null>(null);
