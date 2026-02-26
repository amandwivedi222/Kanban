import { User, LoginCredentials } from '../types/auth';
import { Project, CreateProjectData, UpdateProjectData } from '../types/project';
import { Task, CreateTaskData, UpdateTaskData } from '../types/task';

const API_BASE_URL = 'http://localhost:3001/api';

class ApiService {
  private getHeaders(includeAuth = false): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      const token = localStorage.getItem('token');
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || 'An error occurred');
    }
    return response.json();
  }

  // Auth endpoints
  async login(credentials: LoginCredentials): Promise<{ token: string; user: User }> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(credentials),
    });
    return this.handleResponse(response);
  }

  async register(userData: LoginCredentials & { username: string; role?: string }): Promise<{ user: User }> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(userData),
    });
    return this.handleResponse(response);
  }

  // Project endpoints
  async getProjects(): Promise<Project[]> {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      headers: this.getHeaders(true),
    });
    return this.handleResponse(response);
  }

  async getProject(id: string): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      headers: this.getHeaders(true),
    });
    return this.handleResponse(response);
  }

  async createProject(data: CreateProjectData): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async updateProject(id: string, data: UpdateProjectData): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async deleteProject(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(true),
    });
    await this.handleResponse(response);
  }

  // Task endpoints
  async getTasks(projectId: string): Promise<Task[]> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks`, {
      headers: this.getHeaders(true),
    });
    return this.handleResponse(response);
  }

  async getTask(projectId: string, id: string): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${id}`, {
      headers: this.getHeaders(true),
    });
    return this.handleResponse(response);
  }

  async createTask(projectId: string, data: CreateTaskData): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks`, {
      method: 'POST',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async updateTask(projectId: string, id: string, data: UpdateTaskData): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async deleteTask(projectId: string, id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(true),
    });
    await this.handleResponse(response);
  }

  // Subtask endpoints
  async getSubtasks(projectId: string, parentTaskId: string): Promise<Task[]> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${parentTaskId}/subtasks`, {
      headers: this.getHeaders(true),
    });
    return this.handleResponse(response);
  }

  async createSubtask(projectId: string, parentTaskId: string, data: CreateTaskData): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${parentTaskId}/subtasks`, {
      method: 'POST',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async updateSubtask(projectId: string, parentTaskId: string, subtaskId: string, data: UpdateTaskData): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/tasks/${parentTaskId}/subtasks/${subtaskId}`, {
      method: 'PUT',
      headers: this.getHeaders(true),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }
}

export const apiService = new ApiService();