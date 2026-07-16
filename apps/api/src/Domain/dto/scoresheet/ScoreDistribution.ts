export interface ScoreHistogramBucket {
  bucketStart: number;
  bucketEnd: number;
  count: number;
}

export interface ScoreColumnDistribution {
  columnId: number;
  columnName: string;
  maxPoints: number | null;
  passThreshold: number | null;
  gradedCount: number;
  ungradedCount: number;
  mean: number | null;
  median: number | null;
  passRate: number | null;
  buckets: ScoreHistogramBucket[];
}

export interface ScoreDistribution {
  sheetId: number;
  columns: ScoreColumnDistribution[];
}
