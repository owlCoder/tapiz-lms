import type { ScoreDistribution } from "../../../shared/models/ScoreDistribution";

export function buildMockScoreDistribution(): ScoreDistribution {
  return {
    sheetId: -1,
    columns: [
      {
        columnId: 1, columnName: "Midterm", maxPoints: 30, passThreshold: 15,
        gradedCount: 5, ungradedCount: 0, mean: 17.2, median: 18, passRate: 80,
        buckets: [
          { bucketStart: 0, bucketEnd: 10, count: 1 },
          { bucketStart: 10, bucketEnd: 20, count: 2 },
          { bucketStart: 20, bucketEnd: 30, count: 2 },
        ],
      },
      {
        columnId: 2, columnName: "Project", maxPoints: 30, passThreshold: 15,
        gradedCount: 5, ungradedCount: 0, mean: 24.8, median: 26, passRate: 100,
        buckets: [
          { bucketStart: 0, bucketEnd: 10, count: 0 },
          { bucketStart: 10, bucketEnd: 20, count: 1 },
          { bucketStart: 20, bucketEnd: 30, count: 4 },
        ],
      },
    ],
  };
}
