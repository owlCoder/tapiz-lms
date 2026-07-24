import { Check } from "@tapizlabs/ui";

export function RoleFeatureList({ items }: { items: string[] }) {
  return (
    <ul className="lp-tour-feature-list">
      {items.map((item) => (
        <li key={item}>
          <Check size={14} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
