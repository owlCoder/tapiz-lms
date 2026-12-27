import { Check } from "@tapizlabs/ui";
import { useLanguage } from "../../../hooks/useLanguage";
import { AccountRow } from "./AccountRow";
import { LanguageFlag } from "./LanguageFlag";
import { LANGUAGES } from "./languages";

export function AccountLanguages({ onPicked }: { onPicked: () => void }) {
  const { language, setLanguage } = useLanguage();
  return LANGUAGES.map(({ id, name }) => (
    <AccountRow
      key={id}
      icon={<LanguageFlag language={id} />}
      label={name}
      end={id === language ? <Check size={15} /> : undefined}
      className={id === language ? "is-selected" : ""}
      onClick={() => {
        setLanguage(id);
        onPicked();
      }}
    />
  ));
}
