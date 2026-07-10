import {
  UpdateActionButton,
  UpdateProgressBar,
  UpdateReleaseDetails,
  UpdateStatusCopy,
  UpdateStatusIcon,
  useUpdateCheck,
} from "./update-section";

export function UpdateCheckPage() {
  const { status, progress, isSuccess, startCheck } = useUpdateCheck();

  return (
    <div className="rounded-lg flex flex-col items-center justify-center border border-border bg-ink-200 p-6 text-center animate-fade-in-up">
      <div className="w-full">
        <UpdateStatusIcon status={status} isSuccess={isSuccess} />
        <UpdateStatusCopy status={status} isSuccess={isSuccess} />
        {status === "checking" && <UpdateProgressBar progress={progress} />}
        {isSuccess && <UpdateReleaseDetails />}
        <UpdateActionButton status={status} onStartCheck={startCheck} />
      </div>
    </div>
  );
}
