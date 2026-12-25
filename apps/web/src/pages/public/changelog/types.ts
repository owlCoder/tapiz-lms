export interface ChangeEntry {
  type: "new" | "improved" | "fix";
  key: string;
}

export interface ReleaseHighlight {
  image: string;
  titleKey: string;
  descriptionKey: string;
}

export interface Release {
  version: string;
  date: string;
  tag: string;
  changes: ChangeEntry[];
  highlights?: ReleaseHighlight[];
  expiryDays?: number;
}

export interface TypeBadgeProps {
  type: ChangeEntry["type"];
  label: string;
}

export interface TagBadgeProps {
  label: string;
}

export interface ReleaseCardProps {
  release: Release;
  index: number;
}

export interface ReleaseTimelineProps {
  releases: Release[];
}
