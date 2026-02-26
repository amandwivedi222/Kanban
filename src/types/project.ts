export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'archived';
  createdBy: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  // Add snake_case fields for API compatibility
  created_at?: string;
  updated_at?: string;
}

export interface CreateProjectData {
  name: string;
  description: string;
  status?: 'active' | 'completed' | 'archived';
}

export interface UpdateProjectData extends CreateProjectData {}