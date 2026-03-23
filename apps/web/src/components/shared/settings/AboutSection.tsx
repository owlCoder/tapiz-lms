import { useState, useEffect } from "react";
import * as Icon from "../../icons";
import { Spinner } from "../../ui/Spinner";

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
  
  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (error) return (
    <div className="flex flex-col items-center gap-3 py-10" style={{ color: "var(--s-muted)" }}>
      <Icon.Info size={32} className="opacity-40" />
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