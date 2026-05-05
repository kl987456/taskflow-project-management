import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { tasksApi } from '../api/tasks';
import TaskCard from '../components/tasks/TaskCard';
import TaskFilters from '../components/tasks/TaskFilters';
import TaskForm from '../components/tasks/TaskForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { PageSpinner } from '../components/common/Spinner';

export default function MyTasks() {
  const [tasks, setTasks]       = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState({ status: '', priority: '', search: '', overdue: '', page: 1 });

  const [editTask, setEditTask]           = useState(null);
  const [taskFormOpen, setTaskFormOpen]   = useState(false);
  const [taskFormLoading, setTaskFormLoading] = useState(false);

  const [deleteTask, setDeleteTask]       = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await tasksApi.getMyTasks(filters);
      setTasks(data.data);
      setMeta(data.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  async function handleUpdateTask(form) {
    setTaskFormLoading(true);
    try {
      await tasksApi.update(editTask.id, form);
      toast.success('Task updated');
      setEditTask(null);
      setTaskFormOpen(false);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTaskFormLoading(false);
    }
  }

  async function handleDeleteTask() {
    setDeleteLoading(true);
    try {
      await tasksApi.delete(deleteTask.id);
      toast.success('Task deleted');
      setDeleteTask(null);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">My Tasks</h2>
        {meta && <p className="text-sm text-gray-500">{meta.total} task{meta.total !== 1 ? 's' : ''} assigned to you</p>}
      </div>

      <TaskFilters filters={filters} onChange={(f) => setFilters({ ...f, page: 1 })} />

      {loading ? (
        <PageSpinner />
      ) : tasks.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400 text-sm">No tasks assigned to you.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              canEdit
              onEdit={(task) => { setEditTask(task); setTaskFormOpen(true); }}
              onDelete={setDeleteTask}
            />
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            className="btn-secondary"
            disabled={!meta.hasPrevPage}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">Page {meta.page} of {meta.totalPages}</span>
          <button
            className="btn-secondary"
            disabled={!meta.hasNextPage}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      <TaskForm
        open={taskFormOpen}
        onClose={() => { setTaskFormOpen(false); setEditTask(null); }}
        onSubmit={handleUpdateTask}
        initial={editTask}
        members={[]}
        loading={taskFormLoading}
      />

      <ConfirmDialog
        open={Boolean(deleteTask)}
        onClose={() => setDeleteTask(null)}
        onConfirm={handleDeleteTask}
        loading={deleteLoading}
        title="Delete Task"
        message={`Delete "${deleteTask?.title}"? This cannot be undone.`}
      />
    </div>
  );
}
