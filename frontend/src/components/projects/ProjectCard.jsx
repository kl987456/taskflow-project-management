import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';

const STATUS_COLORS = {
  active:    'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  archived:  'bg-gray-100 text-gray-500',
};

export default function ProjectCard({ project, onDelete, onEdit, isAdmin }) {
  const completionPct =
    project.task_count > 0
      ? Math.round((project.completed_count / project.task_count) * 100)
      : 0;

  return (
    <div className="card hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <Link
            to={`/projects/${project.id}`}
            className="text-sm font-semibold text-gray-900 hover:text-brand-700 transition-colors line-clamp-1"
          >
            {project.name}
          </Link>
          {project.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{project.description}</p>
          )}
        </div>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shrink-0 ${STATUS_COLORS[project.status]}`}
        >
          {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
        </span>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{project.completed_count || 0} / {project.task_count || 0} tasks</span>
          <span>{completionPct}%</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-500 rounded-full transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>{project.member_count} member{project.member_count !== 1 ? 's' : ''}</span>
        </div>
        <span>{format(parseISO(project.created_at), 'MMM d, yyyy')}</span>
      </div>

      {isAdmin && (
        <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.preventDefault(); onEdit(project); }}
            className="text-xs text-brand-600 hover:text-brand-800 transition-colors"
          >
            Edit
          </button>
          <button
            onClick={(e) => { e.preventDefault(); onDelete(project); }}
            className="text-xs text-red-500 hover:text-red-700 transition-colors"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
