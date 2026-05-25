import { atom } from "jotai";
import type { ToastState } from "./types";

export const toastAtom = atom<ToastState | null>(null);
