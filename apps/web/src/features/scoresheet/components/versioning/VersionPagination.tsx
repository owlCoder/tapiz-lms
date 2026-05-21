// Pagination strip for the version history list.
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "../../../../shared/components/icons";

interface Props {
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPrev: () => void;
  onNext: () => void;
}

export function VersionPagination({ page, totalPages, totalCount, pageSize, onPrev, onNext }: Props) {
  const { t } = useTranslation("scoresheet");
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

  return (
    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
      <span className="text-[11px] text-primary-600 font-medium">
        {from}–{to} od {totalCount}
      </span>
      <div className="flex gap-1.5">
        <button
          onClick={onPrev}
          disabled={page <= 1}
          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100"
          title={t("pagination.prev")}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={onNext}
          disabled={page >= totalPages}
          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100"
          title={t("pagination.next")}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
