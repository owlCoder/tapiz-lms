/** A public, opaque rotation-family view. It deliberately excludes token/JTI/hash material. */
export interface ActiveSessionDto {
  id: string;
  clientName: string | null;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  isCurrent: boolean;
}
