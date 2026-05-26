import { useEffect, useState } from "react";
import { releasesSchema } from "./schema";
import type { Release } from "./types";

export function useChangelogReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetch("/changelog.json")
      .then((response) => response.json())
      .then((data: unknown) => {
        const parsed = releasesSchema.safeParse(data);
        if (active) setReleases(parsed.success ? parsed.data : []);
      })
      .catch(() => {
        if (active) setReleases([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { releases, loading };
}
