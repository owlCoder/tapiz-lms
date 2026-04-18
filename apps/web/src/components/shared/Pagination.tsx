// Numbered pagination control with prev/next buttons.
import * as Icon from "../icons";
interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const ChevronLeft = () => (
  <Icon.ChevronLeft size={14} />
);
const ChevronRight = () => (
  <Icon.ChevronRight size={14} />
);

export function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-3 pt-3 px-2 border-t border-gray-100">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 disabled:opacity-30 transition-colors"
      >
        <ChevronLeft />
      </button>
      <span className="text-xs text-primary-500/80">Strana {page} / {totalPages}</span>
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors"
      >
        <ChevronRight />
      </button>
    </div>
  );
}
