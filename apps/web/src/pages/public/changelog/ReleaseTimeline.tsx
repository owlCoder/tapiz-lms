import { ReleaseCard } from "./ReleaseCard";
import type { ReleaseTimelineProps } from "./types";

export function ReleaseTimeline({ releases }: ReleaseTimelineProps) {
  return (
    <div className="lp-changelog-timeline">
      <div className="lp-changelog-timeline-rail" />
      <div className="lp-changelog-timeline-list">
        {releases.map((release, index) => (
          <ReleaseCard key={`${release.version}-${release.date}`} release={release} index={index} />
        ))}
      </div>
    </div>
  );
}
