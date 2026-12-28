import { useNamespace } from "../../../i18n/useNamespace";
import { SearchInput as TapizSearchInput } from "@stative/ui";
import type { SearchInputProps as TapizSearchInputProps } from "@stative/ui";

interface Props extends Omit<TapizSearchInputProps, "clearTitle" | "placeholder"> {
  placeholder?: string;
}

export function SearchInput({ placeholder, ...props }: Props) {
  const { t } = useNamespace("common");

  return (
    <TapizSearchInput
      {...props}
      placeholder={placeholder ?? t("common.search")}
      clearTitle={t("common.clearSearch")}
    />
  );
}
