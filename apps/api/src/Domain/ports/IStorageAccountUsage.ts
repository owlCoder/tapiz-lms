/** What the storage provider counts for the whole account, every bucket together. */
export interface StorageAccountFigures {
  storedBytes: number;
  /** Operations since the start of the current month. */
  classAOps: number;
  classBOps: number;
  readAt: string;
}

export interface IStorageAccountUsage {
  /** `null` when the provider cannot be asked right now. Never throws. */
  read(): Promise<StorageAccountFigures | null>;
}
