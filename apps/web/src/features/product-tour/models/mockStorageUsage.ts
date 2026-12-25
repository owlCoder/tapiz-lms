import type { DemoTranslator } from "./demoTranslator";

export type MockStorageBucket = {
  id: string;
  label: string;
  usedGb: number;
};

export type MockStorageOverview = {
  quotaGb: number;
  buckets: MockStorageBucket[];
};

export function buildMockStorageOverview(t: DemoTranslator): MockStorageOverview {
  return {
    quotaGb: 250,
    buckets: [
      { id: "materials", label: t("demoLabels.storageMaterials"), usedGb: 84.2 },
      { id: "submissions", label: t("demoLabels.storageSubmissions"), usedGb: 52.7 },
      { id: "documents", label: t("demoLabels.storageDocuments"), usedGb: 21.4 },
      { id: "media", label: t("demoLabels.storageMedia"), usedGb: 14.9 },
    ],
  };
}
