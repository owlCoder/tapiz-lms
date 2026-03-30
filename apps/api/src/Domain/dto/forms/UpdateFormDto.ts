export interface UpdateFormDto {
  title?: string;
  description?: string;
  isActive?: boolean;
  slug?: string;  
  questions?: { label: string; type?: string; required?: boolean; options?: any[]; }[];
}