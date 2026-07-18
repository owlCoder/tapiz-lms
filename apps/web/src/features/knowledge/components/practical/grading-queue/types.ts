import type { UngradedSubmissionDto } from "../../../models/PracticalActivity";

export interface GradingQueueRowProps {
  item: UngradedSubmissionDto;
  onOpen: (item: UngradedSubmissionDto) => void;
}
