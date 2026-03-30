export interface UpdateFormDto {
  title?: string;
  description?: string;
  isActive?: boolean;
  slug?: string;  
  questions?: {
    id?: number;
    label: string;
    type?: string;
    required?: boolean;
    options?: any[];
    position?: number;
  }[];
}