import { Suspense } from "react";
import { illustrationMap } from "./illustrations/illustrationMap";

interface Props {
  image: string;
  title: string;
  description: string;
  /** The side the slide comes in from. */
  direction: "next" | "back";
}

/** One change: its drawing above, then what it means. */
export function WhatsNewSlide({ image, title, description, direction }: Props) {
  const Illustration = illustrationMap[image];
  return (
    <div className={`whatsnew-slide is-${direction}`} aria-live="polite">
      <div className="whatsnew-stage">
        {Illustration && (
          <Suspense fallback={null}>
            <Illustration />
          </Suspense>
        )}
      </div>
      <h4>{title}</h4>
      <p>{description}</p>
    </div>
  );
}
