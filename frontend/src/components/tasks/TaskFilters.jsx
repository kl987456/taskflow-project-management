export default function TaskFilters({ filters, onChange }) {
  function set(key) {
    return (e) => onChange({ ...filters, [key]: e.target.value });
  }

  function reset() {
    onChange({ status: '', priority: '', search: '', overdue: '' });
  }

  const dirty =
    filters.status || filters.priority || filters.search || filters.overdue;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        className="input w-52"
        placeholder="Search tasks…"
        value={filters.search}
        onChange={set('search')}
      />

      <select className="input w-36" value={filters.status} onChange={set('status')}>
        <option value="">All Status</option>
        <option value="pending">Pending</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
      </select>

      <select className="input w-36" value={filters.priority} onChange={set('priority')}>
        <option value="">All Priority</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={filters.overdue === 'true'}
          onChange={(e) => onChange({ ...filters, overdue: e.target.checked ? 'true' : '' })}
          className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
        />
        Overdue only
      </label>

      {dirty && (
        <button onClick={reset} className="text-sm text-brand-600 hover:underline">
          Clear filters
        </button>
      )}
    </div>
  );
}
