import React, { useState, useEffect } from 'react';
import { Plus, MoreHorizontal, ArrowUp, ArrowDown, Minus, Bug, BookOpen, CheckSquare, Zap, ChevronDown, ChevronRight } from 'lucide-react';
import { Task, CreateTaskData, UpdateTaskData } from '../types/task';
import { Project } from '../types/project';
import { apiService } from '../services/api';
import { TaskForm } from './TaskForm';
import { TaskCard } from './TaskCard';
import { SubtaskList } from './SubtaskList';
import { useAuth } from '../hooks/useAuth';

interface TaskBoardProps {
  project: Project;
  onBack: () => void;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ project, onBack }) => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showSubtaskForm, setShowSubtaskForm] = useState<string | null>(null);

  const columns = [
    { id: 'todo', title: 'To Do', color: 'bg-gray-100' },
    { id: 'in-progress', title: 'In Progress', color: 'bg-blue-50' },
    { id: 'done', title: 'Done', color: 'bg-green-50' }
  ];

  useEffect(() => {
    loadTasks();
  }, [project.id]);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.getTasks(project.id);

      // Map snake_case to camelCase for parentTaskId
      const mappedData = (data as any[]).map(task => ({
        ...task,
        parentTaskId: task.parent_task_id
      }));

      // Only parent tasks (no subtasks as cards)
      let parentTasks = mappedData.filter(task => !task.parentTaskId);
      let subtasks = mappedData.filter(task => task.parentTaskId);

      if (user?.role === 'user') {
        parentTasks = parentTasks.filter(task => task.assignee === user.username || task.assignee === user.email);
        const parentTaskIds = new Set(parentTasks.map(t => t.id));
        subtasks = subtasks.filter(
          subtask =>
            (subtask.assignee === user.username || subtask.assignee === user.email) &&
            parentTaskIds.has(subtask.parentTaskId)
        );
      }

      // Only parent tasks as cards, with their subtasks nested
      const tasksWithSubtasks = parentTasks.map(task => ({
        ...task,
        subtasks: subtasks.filter(subtask => subtask.parentTaskId === task.id)
      }));

      setTasks(tasksWithSubtasks);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTask = async (data: CreateTaskData) => {
    try {
      await apiService.createTask(project.id, data);
      await loadTasks();
      setShowTaskForm(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create task');
    }
  };

  const handleCreateSubtask = async (parentTaskId: string, data: CreateTaskData) => {
    try {
      await apiService.createSubtask(project.id, parentTaskId, data);
      await loadTasks();
      setShowSubtaskForm(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create subtask');
    }
  };

  const handleUpdateTask = async (data: UpdateTaskData) => {
    if (!editingTask) return;
    try {
      await apiService.updateTask(project.id, editingTask.id, data);
      await loadTasks();
      setEditingTask(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await apiService.deleteTask(project.id, taskId);
      await loadTasks();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete task');
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    const findTask = (tasks: Task[]): Task | undefined => {
      for (const task of tasks) {
        if (task.id === taskId) return task;
        if (task.subtasks) {
          const subtask = task.subtasks.find(st => st.id === taskId);
          if (subtask) return subtask;
        }
      }
      return undefined;
    };
    
    const task = findTask(tasks);
    if (!task) return;

    try {
      await apiService.updateTask(project.id, taskId, { ...task, status: newStatus as any });
      await loadTasks();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update task status');
    }
  };

  const getTasksByStatus = (status: string) => {
    // Only parent tasks as cards
    return tasks.filter(task => task.status === status);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      {user && user.role === 'admin' && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={onBack}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                ← Back to Projects
              </button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">{project.name}</h1>
                <p className="text-gray-600 text-sm">{project.description}</p>
              </div>
            </div>
            <button
              onClick={() => setShowTaskForm(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
              style={{ display: user && (user.role as string) === 'user' ? 'none' : undefined }}
            >
              <Plus size={20} />
              <span>Create Task</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-md p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Kanban Board */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((column) => (
            <div key={column.id} className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className={`${column.color} px-4 py-3 border-b border-gray-200 rounded-t-lg`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">{column.title}</h3>
                  <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded-full text-xs">
                    {getTasksByStatus(column.id).length}
                  </span>
                </div>
              </div>
              
              <div className="p-4 space-y-3 min-h-[400px]">
                {getTasksByStatus(column.id).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={user?.role === 'admin' ? () => setEditingTask(task) : undefined}
                    onDelete={user?.role === 'admin' ? () => handleDeleteTask(task.id) : undefined}
                    onStatusChange={user?.role === 'admin' ? (newStatus) => handleStatusChange(task.id, newStatus) : undefined}
                    onView={() => setSelectedTask(task)}
                  />
                ))}
                
                {getTasksByStatus(column.id).length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-sm">No issues</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Task Forms and Modals */}
      {showTaskForm && user?.role === 'admin' && (
        <TaskForm
          projectId={project.id}
          onSubmit={handleCreateTask}
          onCancel={() => setShowTaskForm(false)}
        />
      )}

      {showSubtaskForm && user?.role === 'admin' && (
        <TaskForm
          projectId={project.id}
          parentTaskId={showSubtaskForm}
          onSubmit={(data) => handleCreateSubtask(showSubtaskForm, data)}
          onCancel={() => setShowSubtaskForm(null)}
          isSubtask={true}
        />
      )}

      {editingTask && user?.role === 'admin' && (
        <TaskForm
          projectId={project.id}
          task={editingTask}
          onSubmit={handleUpdateTask}
          onCancel={() => setEditingTask(null)}
        />
      )}

      {selectedTask && (
        <TaskDetail
          task={selectedTask}
          project={project}
          onClose={() => setSelectedTask(null)}
          onEdit={user?.role === 'admin' ? () => {
            setEditingTask(selectedTask);
            setSelectedTask(null);
          } : undefined}
          onDelete={user?.role === 'admin' ? () => {
            handleDeleteTask(selectedTask.id);
            setSelectedTask(null);
          } : undefined}
          onCreateSubtask={user?.role === 'admin' ? () => {
            setShowSubtaskForm(selectedTask.id);
            setSelectedTask(null);
          } : undefined}
          onRefresh={loadTasks}
        />
      )}
    </div>
  );
};

const TaskDetail: React.FC<{
  task: Task;
  project: Project;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onCreateSubtask?: () => void;
  onRefresh: () => void;
}> = ({ task, project, onClose, onEdit, onDelete, onCreateSubtask, onRefresh }) => {
  const [subtasks, setSubtasks] = useState<Task[]>([]);
  const [isLoadingSubtasks, setIsLoadingSubtasks] = useState(false);
  const [parentTaskTitle, setParentTaskTitle] = useState<string | null>(null);

  useEffect(() => {
    if (!task.parentTaskId) {
      loadSubtasks();
    }
    if (task.parentTaskId) {
      apiService.getTask(project.id, task.parentTaskId)
        .then(parentTask => setParentTaskTitle(parentTask.title))
        .catch(() => setParentTaskTitle(null));
    }
  }, [task.id]);

  const loadSubtasks = async () => {
    try {
      setIsLoadingSubtasks(true);
      const data = await apiService.getSubtasks(project.id, task.id);
      setSubtasks(data);
    } catch (error) {
      console.error('Failed to load subtasks:', error);
    } finally {
      setIsLoadingSubtasks(false);
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <ArrowUp className="w-4 h-4 text-red-600" />;
      case 'medium': return <Minus className="w-4 h-4 text-yellow-600" />;
      case 'low': return <ArrowDown className="w-4 h-4 text-green-600" />;
      default: return <Minus className="w-4 h-4 text-gray-600" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'story': return <BookOpen className="w-4 h-4 text-green-600" />;
      case 'task': return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case 'bug': return <Bug className="w-4 h-4 text-red-600" />;
      case 'epic': return <Zap className="w-4 h-4 text-purple-600" />;
      default: return <CheckSquare className="w-4 h-4 text-blue-600" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-screen overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <div className="flex items-center space-x-3">
              {getTypeIcon(task.type || 'task')}
              <h2 className="text-xl font-semibold text-gray-900">{task.title}</h2>
              {task.parentTaskId && (
                <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs flex items-center">
                  Subtask
                  <span className="ml-2 font-mono">TASK-{task.parentTaskId.slice(-4).toUpperCase()}</span>
                  {parentTaskTitle && (
                    <span className="ml-2 text-gray-800 font-semibold">({parentTaskTitle})</span>
                  )}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {onEdit && (
                <button
                  onClick={onEdit}
                  className="text-blue-600 hover:text-blue-800 px-3 py-1 rounded"
                >
                  Edit
                </button>
              )}
              {!task.parentTaskId && onCreateSubtask && (
                <button
                  onClick={onCreateSubtask}
                  className="text-green-600 hover:text-green-800 px-3 py-1 rounded"
                >
                  Add Subtask
                </button>
              )}
              {onDelete && (
                <button
                  onClick={onDelete}
                  className="text-red-600 hover:text-red-800 px-3 py-1 rounded"
                >
                  Delete
                </button>
              )}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                task.status === 'todo' ? 'bg-gray-100 text-gray-800' :
                task.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
                {task.status.replace('-', ' ').toUpperCase()}
              </span>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <div className="flex items-center space-x-2">
                {getPriorityIcon(task.priority)}
                <span className="capitalize">{task.priority}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <div className="flex items-center space-x-2">
                {getTypeIcon(task.type || 'task')}
                <span className="capitalize">{task.type || 'task'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Created</label>
              <span className="text-gray-600">
                {task.created_at && !isNaN(new Date(task.created_at).getTime())
                  ? new Date(task.created_at).toLocaleDateString()
                  : '-'}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <span className="text-gray-600">
                {task.due_date && !isNaN(new Date(task.due_date).getTime())
                  ? new Date(task.due_date).toLocaleDateString()
                  : '-'}
              </span>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <div className="bg-gray-50 rounded-md p-4">
              <p className="text-gray-700 whitespace-pre-wrap">{task.description || 'No description provided.'}</p>
            </div>
          </div>

          {task.labels && task.labels.length > 0 && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Labels</label>
              <div className="flex flex-wrap gap-2">
                {task.labels.map((label, index) => (
                  <span
                    key={index}
                    className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Subtasks Section */}
          {!task.parentTaskId && (
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Subtasks</h3>
                {onCreateSubtask && (
                  <button
                    onClick={onCreateSubtask}
                    className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                  >
                    Add Subtask
                  </button>
                )}
              </div>
              
              {isLoadingSubtasks ? (
                <div className="flex justify-center py-4">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : subtasks.length > 0 ? (
                <SubtaskList 
                  subtasks={subtasks} 
                  onRefresh={() => {
                    loadSubtasks();
                    onRefresh();
                  }}
                  projectId={project.id}
                />
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <p className="text-sm">No subtasks yet</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};