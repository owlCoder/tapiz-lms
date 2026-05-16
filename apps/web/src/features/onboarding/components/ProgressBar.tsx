export function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i < current
              ? "flex-1 h-1 bg-primary-600"
              : i === current
                ? "flex-1 h-1 bg-primary-300"
                : "w-1.5 h-1.5 bg-gray-200 shrink-0"
          }`}
        />
      ))}
    </div>
  );
}