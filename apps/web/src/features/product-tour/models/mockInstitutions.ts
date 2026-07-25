import type { DemoTranslator } from "./demoTranslator";

export type MockInstitutionLicense = {
  id: string;
  name: string;
  plan: string;
  seatsUsed: number;
  seatsTotal: number;
  renewsInDays: number;
};

export function buildMockInstitutions(t: DemoTranslator): MockInstitutionLicense[] {
  return [
    { id: "fts", name: t("demoLabels.institutionFts"), plan: "Campus", seatsUsed: 48, seatsTotal: 60, renewsInDays: 214 },
    { id: "fon", name: t("demoLabels.institutionFon"), plan: "Pro", seatsUsed: 9, seatsTotal: 10, renewsInDays: 32 },
    { id: "med", name: t("demoLabels.institutionMed"), plan: "Starter", seatsUsed: 2, seatsTotal: 2, renewsInDays: 0 },
  ];
}
