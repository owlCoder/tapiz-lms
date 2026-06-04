import { Pagination as TapizPagination } from "@tapizlabs/ui";
import type { PaginationProps as TapizPaginationProps } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

type Props = Omit<TapizPaginationProps, "labels">;

export function Pagination(props: Props) {
  const { t } = useTranslation("dashboard");

  return (
    <TapizPagination
      {...props}
      labels={{
        showing: ({ from, to, total }) => t("pagination.showing", { from, to, total }),
        page: ({ page, totalPages }) => t("pagination.page", { page, totalPages }),
        prev: t("pagination.prev"),
        next: t("pagination.next"),
        prevTitle: t("pagination.prevTitle"),
        nextTitle: t("pagination.nextTitle"),
      }}
    />
  );
}
