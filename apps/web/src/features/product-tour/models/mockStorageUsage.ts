export type MockStorageBucket = {
  id: string;
  label: string;
  usedGb: number;
};

export type MockStorageOverview = {
  quotaGb: number;
  buckets: MockStorageBucket[];
};

export function buildMockStorageOverview(): MockStorageOverview {
  return {
    quotaGb: 250,
    buckets: [
      { id: "materials", label: "Teaching materials", usedGb: 84.2 },
      { id: "submissions", label: "Student submissions", usedGb: 52.7 },
      { id: "documents", label: "Documents", usedGb: 21.4 },
      { id: "media", label: "Media and recordings", usedGb: 14.9 },
    ],
  };
}
