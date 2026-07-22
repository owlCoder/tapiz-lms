import type { CSSProperties } from "react";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";

type NodeStyle = CSSProperties & { "--accent"?: string; "--float-delay"?: string };

const VIEW_W = 460;
const VIEW_H = 400;
const HUB = { x: VIEW_W / 2, y: VIEW_H / 2, size: 104 };
const ORBIT_RADIUS = 158;
// Deterministic per-index variation (not random per render) so satellites
// don't sit on a perfectly mechanical circle - alternating radius/size reads
// more like an organic constellation orbiting the hub.
const RADIUS_JITTER = [0, -14, 10, -8, 14, -10, 6];
const SATELLITE_SIZES = [66, 58, 70, 60, 64, 58, 68];

/*
 * Interactive hub-and-spoke ecosystem diagram: LMS sits in the hub (it's the
 * ecosystem's identity/SSO provider - every other product is a spoke), and
 * every OTHER product from TAPIZ_PRODUCTS gets a satellite node, spaced
 * evenly around a circle (angle step = 360/count) so the layout scales
 * automatically as products are added/removed - nothing here is hand-tuned
 * per product count.
 *
 * The connecting lines are a plain SVG (positions only, no per-product art);
 * each node is real HTML absolutely-positioned to match the SVG's
 * coordinate space 1:1 (viewBox mapped via percentage insets) so a
 * satellite can be a real link rendering that product's actual colored
 * EcosystemLogoMark (tone="solid": tile + brand-accent glyph) instead of a
 * generic hand-drawn icon. Hovering a node lifts it slightly and glows with
 * that product's own accent color (--accent, set inline per node); clicking
 * opens that product's site in a new tab.
 */
export function FooterIllustration() {
  const products = useEcosystemProducts();
  const hub = products.find((p) => p.key === "lms");
  const satellites = products.filter((p) => p.key !== "lms");

  const nodes = satellites.map((product, i) => {
    const angle = (i / satellites.length) * Math.PI * 2 - Math.PI / 2;
    const radius = ORBIT_RADIUS + (RADIUS_JITTER[i % RADIUS_JITTER.length] ?? 0);
    const size = SATELLITE_SIZES[i % SATELLITE_SIZES.length] ?? 60;
    return {
      product,
      size,
      x: HUB.x + Math.cos(angle) * radius,
      y: HUB.y + Math.sin(angle) * radius,
    };
  });

  return (
    <div className="lp-footer-diagram">
      <svg className="lp-footer-diagram-lines" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} fill="none" aria-hidden="true">
        {nodes.map(({ product, x, y }) => (
          <path key={product.key} d={`M${HUB.x} ${HUB.y}L${x} ${y}`} stroke="var(--lp-rust)" strokeWidth={3} strokeLinecap="round" />
        ))}
      </svg>

      {hub && (
        <a
          href={hub.url}
          target="_blank"
          rel="noopener noreferrer"
          className="lp-footer-diagram-node lp-footer-diagram-hub"
          style={{
            left: `${(HUB.x / VIEW_W) * 100}%`,
            top: `${(HUB.y / VIEW_H) * 100}%`,
            width: `${(HUB.size / VIEW_W) * 100}%`,
            aspectRatio: "1 / 1",
            "--accent": hub.accent,
          } as NodeStyle}
          aria-label={hub.name}
        >
          <EcosystemLogoMark variant={hub.logoVariant} size={46} tone="solid" />
        </a>
      )}

      {nodes.map(({ product, x, y, size }, i) => (
        <a
          key={product.key}
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="lp-footer-diagram-node lp-footer-diagram-satellite"
          style={{
            left: `${(x / VIEW_W) * 100}%`,
            top: `${(y / VIEW_H) * 100}%`,
            width: `${(size / VIEW_W) * 100}%`,
            aspectRatio: "1 / 1",
            "--accent": product.accent,
            "--float-delay": `${i * 0.35}s`,
          } as NodeStyle}
          aria-label={product.name}
        >
          <EcosystemLogoMark variant={product.logoVariant} size={Math.round(size * 0.52)} tone="solid" />
        </a>
      ))}
    </div>
  );
}
