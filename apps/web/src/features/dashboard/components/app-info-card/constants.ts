declare const __APP_VERSION__: string;

export const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "26.5.18";
export const VISIBLE_SERVICES = [
  "Tapiz Web UI",
  "Tapiz REST API",
  "PostgreSQL",
  "Tapiz Auth Service",
  "Tapiz Storage Service",
  "Tapiz Email Service",
  "Tapiz PDF Service",
  "Tapiz Excel Service",
];
