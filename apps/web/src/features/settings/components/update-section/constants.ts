import { Book } from "../../../../shared/components/icons";

declare const __APP_VERSION__: string;

export const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
export const RELEASE_DATE = "25.05.2026";
export const RELEASE_NAME = "R.2";

export const LATEST_FEATURES = [
  { icon: Book, text: "Nova arhitektura i UI/UX" },
];
