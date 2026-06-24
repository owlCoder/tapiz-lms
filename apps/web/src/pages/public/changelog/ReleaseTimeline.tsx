import { ReleaseCard } from "./ReleaseCard";
import type { ReleaseTimelineProps } from "./types";

export function ReleaseTimeline({ releases }: ReleaseTimelineProps) {
  return (
    <div className="relative">
      <div className="absolute left-1.75 top-2 bottom-2 w-px hidden sm:block bg-border" />
      <div className="flex flex-col gap-10">
        {releases.map((release, index) => (
          <ReleaseCard key={`${release.version}-${release.date}`} release={release} index={index} />
        ))}
      </div>
    </div>
  );
}
