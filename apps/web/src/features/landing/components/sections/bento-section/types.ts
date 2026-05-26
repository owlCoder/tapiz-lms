import type { ReactNode, RefObject } from "react";

export interface InViewResult {
  ref: RefObject<HTMLDivElement | null>;
  inView: boolean;
}

export interface InViewCardProps {
  inView: boolean;
}

export interface AnimatedBarProps extends InViewCardProps {
  value: number;
  color: string;
  delay?: number;
}

export interface BentoCardModel {
  title: string;
  accent: string;
  sub: string;
  content: ReactNode;
}

export interface BentoCardProps {
  card: BentoCardModel;
}
