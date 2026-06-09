export interface TodoSummaryDto {
  id: number;
  content: string;
  is_done: boolean;
  position: number;
  createdAt: string;
}

export interface CreateTodoDto {
  content: string;
}

export interface UpdateTodoDto {
  content?: string;
  is_done?: boolean;
  position?: number;
}
