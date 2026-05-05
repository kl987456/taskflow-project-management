const STATUS_LABELS = {
  pending:     'Pending',
  in_progress: 'In Progress',
  completed:   'Completed',
  active:      'Active',
  archived:    'Archived',
};

const PRIORITY_LABELS = {
  low:    'Low',
  medium: 'Medium',
  high:   'High',
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge-${priority}`}>
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}
