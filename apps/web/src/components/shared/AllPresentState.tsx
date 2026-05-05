import { CheckCircle } from "../icons";

interface Props {
  message?: string;
  sub?: string;
  className?: string;
}

export function AllPresentState({ message = "Svi studenti su prisutni.", sub, className = "py-8" }: Props) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center mb-2">
        <CheckCircle size={18} className="text-emerald-500" />
      </div>
      <p className="text-sm font-medium text-gray-700">{message}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
