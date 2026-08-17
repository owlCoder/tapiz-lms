import { useEffect, useState } from "react";
import { releaseSchema } from "./schema";
import type { Release } from "./types";

export function useChangelogReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetch("/changelog.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load changelog: ${response.status}`);
        return response.json();
      })
      .then((data: unknown) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          setReleases([]);
          return;
        }

        // Validate releases independently. Previously the whole array went through one safeParse,
        // so a single typo in one release (for example `type: "fixed"`) erased every otherwise
        // valid historical entry and made the public changelog look as though it did not exist.
        const valid = data.flatMap((entry) => {
          const parsed = releaseSchema.safeParse(entry);
          return parsed.success ? [parsed.data] : [];
        });
        setReleases(valid);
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
