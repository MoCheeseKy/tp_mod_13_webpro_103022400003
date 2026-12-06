export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  userId: number;
  createdAt: string;
}
