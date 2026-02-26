import React from 'react';
import { ArrowUp, ArrowDown, Minus, Bug, BookOpen, CheckSquare, Zap, MoreHorizontal } from 'lucide-react';
import { Task } from '../types/task';

interface TaskCardProps {
  task: Task;
  onEdit?: () => void;
  onDelete?: () => void;
  onStatusChange?: (newStatus: string) => void;
  onView: () => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ 
  task, 
  onEdit, 
  onDelete, 
  onStatusChange, 
  onView 
}) => {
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

  const getTaskId = () => {
    return `TASK-${task.id.slice(-4).toUpperCase()}`;
  };

  const getSubtaskProgress = () => {
    if (!task.subtasks || task.subtasks.length === 0) return null;
    const completed = task.subtasks.filter(subtask => subtask.status === 'done').length;
    const total = task.subtasks.length;
    return { completed, total, percentage: Math.round((completed / total) * 100) };
  };

  const progress = getSubtaskProgress();

  return (
    <div 
      className="bg-white border border-gray-200 rounded-md p-3 hover:shadow-md transition-shadow cursor-pointer group"
      onClick={onView}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center space-x-2">
          {getTypeIcon(task.type || 'task')}
          <span className="text-xs text-gray-500 font-medium">{getTaskId()}</span>
        </div>
        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {getPriorityIcon(task.priority)}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit && onEdit();
            }}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
        {task.title}
      </h4>

      {task.description && (
        <p className="text-xs text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {progress && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>Subtasks</span>
            <span>{progress.completed}/{progress.total}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div 
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progress.percentage}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {task.assignee && (
            <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-xs text-white font-medium">
                {task.assignee.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          {task.storyPoints && (
            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
              {task.storyPoints} SP
            </span>
          )}
        </div>

        {task.labels && task.labels.length > 0 && (
          <div className="flex space-x-1">
            {task.labels.slice(0, 2).map((label, index) => (
              <span
                key={index}
                className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs"
              >
                {label}
              </span>
            ))}
            {task.labels.length > 2 && (
              <span className="text-xs text-gray-500">+{task.labels.length - 2}</span>
            )}
          </div>
        )}
      </div>

      {/* Remove status change buttons from the card UI */}
    </div>
  );
};