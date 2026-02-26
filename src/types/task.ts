export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  type: 'story' | 'task' | 'bug' | 'epic';
  projectId: string;
  createdBy: string;
  tenantId: string;
  dueDate?: string;
  due_date?: string;
  assignee?: string;
  storyPoints?: number;
  labels?: string[];
  parentTaskId?: string;
  subtasks?: Task[];
  createdAt: string;
  updatedAt: string;
  // Add snake_case fields for API compatibility
  created_at?: string;
  updated_at?: string;
}

export interface CreateTaskData {
  title: string;
  description: string;
  status?: 'todo' | 'in-progress' | 'done';
  priority?: 'low' | 'medium' | 'high';
  type?: 'story' | 'task' | 'bug' | 'epic';
  dueDate?: string;
  assignee?: string;
  storyPoints?: number;
  labels?: string[];
  parentTaskId?: string;
}

export interface UpdateTaskData extends CreateTaskData {}