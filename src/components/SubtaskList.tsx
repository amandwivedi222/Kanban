import React, { useState } from 'react';
import { CheckSquare, Clock, CheckCircle, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { Task } from '../types/task';
import { apiService } from '../services/api';
import { TaskForm } from './TaskForm';

interface SubtaskListProps {
  subtasks: Task[];
  onRefresh: () => void;
  projectId: string;
}

export const SubtaskList: React.FC<SubtaskListProps> = ({ subtasks, onRefresh, projectId }) => {
  const [editingSubtask, setEditingSubtask] = useState<Task | null>(null);

  const handleStatusChange = async (subtaskId: string, newStatus: string) => {
    try {
      const subtask = subtasks.find(st => st.id === subtaskId);
      if (!subtask) return;
      
      await apiService.updateTask(projectId, subtaskId, { ...subtask, status: newStatus as any });
      onRefresh();
    } catch (error) {
      console.error('Failed to update subtask status:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'todo': return <Clock className="w-4 h-4 text-gray-500" />;
      case 'in-progress': return <CheckSquare className="w-4 h-4 text-blue-500" />;
      case 'done': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <ArrowUp className="w-3 h-3 text-red-600" />;
      case 'medium': return <Minus className="w-3 h-3 text-yellow-600" />;
      case 'low': return <ArrowDown className="w-3 h-3 text-green-600" />;
      default: return <Minus className="w-3 h-3 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'todo': return 'text-gray-600';
      case 'in-progress': return 'text-blue-600';
      case 'done': return 'text-green-600 line-through';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-2">
      {/* Header Row for Subtasks */}
      <div className="flex items-center p-2 font-semibold text-gray-700 bg-gray-100 rounded-md border border-gray-300">
        <span className="w-1/4 border-r border-gray-300 px-2">Name</span>
        <span className="w-1/4 border-r border-gray-300 px-2">Description</span>
        <span className="w-1/4 border-r border-gray-300 px-2">Due Date</span>
        <span className="w-1/4 px-2">Assignee</span>
      </div>
      {subtasks.map((subtask) => (
        <div
          key={subtask.id}
          className="flex items-center p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors border border-gray-200"
        >
          {/* Name */}
          <div className="w-1/4 min-w-0 border-r border-gray-200 px-2">
            <div className="flex items-center space-x-2">
              <span
                className={`text-sm font-medium ${getStatusColor(subtask.status)} cursor-pointer hover:underline`}
                onClick={() => setEditingSubtask(subtask)}
              >
                {subtask.title}
              </span>
            </div>
          </div>
          {/* Description */}
          <div className="w-1/4 min-w-0 border-r border-gray-200 px-2">
            <span className="text-xs text-gray-500 truncate">{subtask.description || '-'}</span>
          </div>
          {/* Due Date */}
          <div className="w-1/4 flex items-center border-r border-gray-200 px-2">
            <span className="text-xs text-gray-700">
              {subtask.dueDate && typeof subtask.dueDate === 'string' ? subtask.dueDate.split('T')[0]
                : subtask.due_date && typeof subtask.due_date === 'string' ? subtask.due_date.split('T')[0]
                : '-'}
            </span>
          </div>
          {/* Assignee */}
          <div className="w-1/4 flex items-center px-2">
            {subtask.assignee ? (
              <div
                className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center"
                title={subtask.assignee}
              >
                <span className="text-xs text-white font-medium">
                  {subtask.assignee.charAt(0).toUpperCase()}
                </span>
              </div>
            ) : (
              <span className="text-xs text-gray-400">-</span>
            )}
          </div>
        </div>
      ))}
      {/* Edit Subtask Modal */}
      {editingSubtask && (
        <TaskForm
          projectId={projectId}
          task={editingSubtask}
          parentTaskId={editingSubtask.parentTaskId || (editingSubtask as any).task_id}
          isSubtask={true}
          onSubmit={async (data) => {
            await apiService.updateSubtask(
              projectId,
              editingSubtask.parentTaskId || (editingSubtask as any).task_id,
              editingSubtask.id,
              data
            );
            setEditingSubtask(null);
            await onRefresh();
          }}
          onCancel={() => setEditingSubtask(null)}
        />
      )}
    </div>
  );
};