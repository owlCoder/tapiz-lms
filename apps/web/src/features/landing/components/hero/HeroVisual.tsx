import { Layers, Shield, Zap } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

type Tile = { title: string; body: string };

const TILE_ICONS = [Zap, Layers, Shield];

export function HeroVisual() {
  const { t } = useNamespace("landing");
  const tiles = t("hero.tiles", { returnObjects: true }) as Tile[];

  return (
    <div className="lp-hero-features">
      <div className="lp-hero-features-grid">
        {tiles.map((tile, index) => {
          const Icon = TILE_ICONS[index % TILE_ICONS.length];
          return (
            <div key={tile.title} className="lp-hero-feature-card">
              <Icon size={32} className="lp-hero-feature-icon" aria-hidden="true" />
              <strong>{tile.title}</strong>
              <span>{tile.body}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
