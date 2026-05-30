export type UpdateCheckStatus = "idle" | "checking" | "success";

export interface UpdateCheckState {
  status: UpdateCheckStatus;
  progress: number;
  isSuccess: boolean;
  startCheck: () => void;
}

export interface UpdateStatusIconProps {
  status: UpdateCheckStatus;
  isSuccess: boolean;
}

export interface UpdateStatusCopyProps {
  status: UpdateCheckStatus;
  isSuccess: boolean;
}

export interface UpdateProgressBarProps {
  progress: number;
}

export interface UpdateActionButtonProps {
  status: UpdateCheckStatus;
  onStartCheck: () => void;
}
