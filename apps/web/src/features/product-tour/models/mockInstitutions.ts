export type MockInstitutionLicense = {
  id: string;
  name: string;
  plan: string;
  seatsUsed: number;
  seatsTotal: number;
  renewsInDays: number;
};

export function buildMockInstitutions(): MockInstitutionLicense[] {
  return [
    { id: "fts", name: "Faculty of Technical Sciences", plan: "Campus", seatsUsed: 48, seatsTotal: 60, renewsInDays: 214 },
    { id: "fon", name: "Faculty of Organizational Sciences", plan: "Pro", seatsUsed: 9, seatsTotal: 10, renewsInDays: 32 },
    { id: "med", name: "Faculty of Medicine", plan: "Starter", seatsUsed: 2, seatsTotal: 2, renewsInDays: 0 },
  ];
}
