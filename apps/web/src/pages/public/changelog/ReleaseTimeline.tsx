import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "@tapizlabs/ui";
import { ReleaseCard } from "./ReleaseCard";
import type { ReleaseTimelineProps } from "./types";

const PAGE_SIZE = 10;

export function ReleaseTimeline({ releases }: ReleaseTimelineProps) {
  const { t } = useTranslation("misc");
  const [shown, setShown] = useState(PAGE_SIZE);

  return (
    <>
      <div className="log-list">
        {releases.slice(0, shown).map((release, index) => (
          <ReleaseCard key={`${release.version}-${release.date}`} release={release} index={index} />
        ))}
      </div>
      {shown < releases.length && (
        <button type="button" className="site-button log-more" onClick={() => setShown((count) => count + PAGE_SIZE)}>
          <ChevronDown size={17} aria-hidden="true" />
          {t("changelog.older")}
        </button>
      )}
    </>
  );
}
