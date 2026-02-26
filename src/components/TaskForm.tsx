import React, { useState } from 'react';
import { X, ArrowUp, ArrowDown, Minus, Bug, BookOpen, CheckSquare, Zap } from 'lucide-react';
import { Task, CreateTaskData, UpdateTaskData } from '../types/task';
import { useAuth } from '../hooks/useAuth';

interface TaskFormProps {
  projectId: string;
  task?: Task;
  parentTaskId?: string;
  isSubtask?: boolean;
  onSubmit: (data: CreateTaskData | UpdateTaskData) => Promise<void>;
  onCancel: () => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({ projectId, task, parentTaskId, isSubtask = false, onSubmit, onCancel }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    type: task?.type || (isSubtask ? 'task' : 'task'),
    assignee: task?.assignee || '',
    storyPoints: task?.storyPoints || 0,
    labels: task?.labels?.join(', ') || '',
    dueDate: task?.dueDate
      ? task.dueDate.split('T')[0]
      : task?.due_date
        ? task.due_date.split('T')[0]
        : '',
    parentTaskId: parentTaskId || task?.parentTaskId
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const submitData = {
        ...formData,
        storyPoints: formData.storyPoints || undefined,
        assignee: formData.assignee || undefined,
        labels: formData.labels ? formData.labels.split(',').map(l => l.trim()).filter(Boolean) : undefined,
        dueDate: formData.dueDate || undefined,
        parentTaskId: formData.parentTaskId || undefined
      };
      await onSubmit(submitData);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'storyPoints' ? parseInt(value) || 0 : value
    }));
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

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <ArrowUp className="w-4 h-4 text-red-600" />;
      case 'medium': return <Minus className="w-4 h-4 text-yellow-600" />;
      case 'low': return <ArrowDown className="w-4 h-4 text-green-600" />;
      default: return <Minus className="w-4 h-4 text-gray-600" />;
    }
  };

  const availableTypes = isSubtask 
    ? [{ value: 'task', label: 'Task', icon: 'task' }]
    : [
        { value: 'story', label: 'Story', icon: 'story' },
        { value: 'task', label: 'Task', icon: 'task' },
        { value: 'bug', label: 'Bug', icon: 'bug' },
        { value: 'epic', label: 'Epic', icon: 'epic' }
      ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-screen overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-gray-900">
              {task
                ? isSubtask
                  ? 'Edit Subtask'
                  : 'Edit Task'
                : isSubtask
                  ? 'Create Subtask'
                  : 'Create Task'}
            </h3>
            <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Remove Issue Type selection for both create and edit */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Summary *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={isSubtask ? "Enter subtask summary" : "Enter issue summary"}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder={isSubtask ? "Enter subtask description" : "Enter issue description"}
              />
            </div>

            {/* Status */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            {/* Priority only for main tasks */}
            {!isSubtask && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                <div className="flex w-full rounded-md overflow-hidden border border-gray-300">
                  {[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'high', label: 'High' }
                  ].map((priority, idx) => (
                    <button
                      key={priority.value}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, priority: priority.value as any }))}
                      className={`flex-1 px-4 py-2 flex items-center justify-center space-x-1 text-sm font-semibold transition-colors
                        ${formData.priority === priority.value
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-100'}
                        ${idx === 0 ? 'rounded-l-md' : ''}
                        ${idx === 2 ? 'rounded-r-md' : ''}
                        border-r last:border-r-0`}
                    >
                      {getPriorityIcon(priority.value)}
                      <span>{priority.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Assignee and Due Date for subtasks, Assignee/Story Points and Labels/Due Date for main tasks */}
            {isSubtask ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Assignee</label>
                  <input
                    type="text"
                    name="assignee"
                    value={formData.assignee}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter assignee name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                  <input
                    type="date"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Assignee</label>
                    <input
                      type="text"
                      name="assignee"
                      value={formData.assignee}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter assignee name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Story Points</label>
                    <input
                      type="number"
                      name="storyPoints"
                      value={formData.storyPoints}
                      onChange={handleInputChange}
                      min="0"
                      max="100"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Labels</label>
                    <input
                      type="text"
                      name="labels"
                      value={formData.labels}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter labels separated by commas"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                    <input
                      type="date"
                      name="dueDate"
                      value={formData.dueDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex space-x-3 pt-4 border-t border-gray-200">
              {user?.role === 'admin' && (
                <>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      task ? 'Update Issue' : isSubtask ? 'Create Subtask' : 'Create Issue'
                    )}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};