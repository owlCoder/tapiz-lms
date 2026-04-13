import { useState, useEffect } from "react";
import { Skeleton } from "../../ui/feedback/Skeleton";
import { Info } from "../../icons";

export function AboutSection() {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  useEffect(() => {
    fetch("https://raw.githubusercontent.com/owlCoder/public_api_buckets/refs/heads/ev/ev-changelog.html")
      .then(r => r.text())
      .then(t => setHtml(t))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);
  
  if (loading) return (
    <div className="space-y-4 py-4">
      <Skeleton className="h-5 w-32" />
      {[0, 1, 2].map(i => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-4/6" />
        </div>
      ))}
    </div>
  );
  if (error) return (
    <div className="flex flex-col items-center gap-3 py-10" style={{ color: "var(--s-muted)" }}>
      <Info size={32} className="opacity-40" />
      <p className="text-sm">Nije moguće učitati sadržaj.</p>
    </div>
  );
  
  return (
    <div className="ev-about-content" style={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="ev-about-scroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden", paddingRight: "4px" }}>
        <div className="ev-about-inner" style={{ maxWidth: "min(100%, 48rem)", marginLeft: "auto", marginRight: "auto" }}>
          <div dangerouslySetInnerHTML={{ __html: html ?? "" }} />
        </div>
      </div>
    </div>
  );
}