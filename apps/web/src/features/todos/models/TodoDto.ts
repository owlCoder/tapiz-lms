export interface TodoSummaryDto {
  id: number;
  content: string;
  isDone: boolean;
  position: number;
  createdAt: string;
}

export interface CreateTodoDto {
  content: string;
}

export interface UpdateTodoDto {
  content?: string;
  isDone?: boolean;
  position?: number;
}
