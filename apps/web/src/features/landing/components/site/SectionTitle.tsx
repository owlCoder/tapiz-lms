import type { ReactNode } from "react";

interface SectionTitleProps {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  text?: string;
  id?: string;
}

export function SectionTitle({ icon, eyebrow, title, text, id }: SectionTitleProps) {
  return (
    <header className="site-title">
      <p className="site-eyebrow">
        <span aria-hidden="true">{icon}</span>
        {eyebrow}
      </p>
      <h2 id={id}>{title}</h2>
      {text ? <p className="site-title__text">{text}</p> : null}
    </header>
  );
}
