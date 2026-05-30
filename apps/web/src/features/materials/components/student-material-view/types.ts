import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";

export interface StudentMaterialViewProps {
  subjectId: number;
}

export interface FolderSectionProps {
  folder: string;
  materials: MaterialSummaryDto[];
}
