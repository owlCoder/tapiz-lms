import { ReleaseCard } from "./ReleaseCard";
import type { ReleaseTimelineProps } from "./types";

export function ReleaseTimeline({ releases }: ReleaseTimelineProps) {
  return (
    <div className="ip-releases tapiz-stagger">
      {releases.map((release, index) => (
        <ReleaseCard key={`${release.version}-${release.date}`} release={release} index={index} />
      ))}
    </div>
  );
}
