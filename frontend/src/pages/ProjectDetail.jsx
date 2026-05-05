import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { projectsApi } from '../api/projects';
import { tasksApi } from '../api/tasks';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/tasks/TaskCard';
import TaskForm from '../components/tasks/TaskForm';
import TaskFilters from '../components/tasks/TaskFilters';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { StatusBadge } from '../components/common/Badge';
import { PageSpinner } from '../components/common/Spinner';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [project, setProject]   = useState(null);
  const [members, setMembers]   = useState([]);
  const [tasks, setTasks]       = useState([]);
  const [taskMeta, setTaskMeta] = useState(null);
  const [loading, setLoading]   = useState(true);

  const [taskFilters, setTaskFilters] = useState({
    status: '', priority: '', search: '', overdue: '', page: 1,
  });

  const [taskFormOpen, setTaskFormOpen]     = useState(false);
  const [taskFormLoading, setTaskFormLoading] = useState(false);
  const [editTask, setEditTask]             = useState(null);

  const [deleteTask, setDeleteTask]         = useState(null);
  const [deleteLoading, setDeleteLoading]   = useState(false);

  const [tab, setTab] = useState('tasks'); // 'tasks' | 'members'

  useEffect(() => {
    Promise.all([
      projectsApi.get(id),
      projectsApi.getMembers(id),
    ]).then(([pRes, mRes]) => {
      setProject(pRes.data.project);
      setMembers(mRes.data.members);
    }).catch(() => {
      toast.error('Project not found');
      navigate('/projects');
    }).finally(() => setLoading(false));
  }, [id, navigate]);

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await projectsApi.listTasks(id, taskFilters);
      setTasks(data.data);
      setTaskMeta(data.meta);
    } catch (err) {
      toast.error(err.message);
    }
  }, [id, taskFilters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  async function handleCreateTask(form) {
    setTaskFormLoading(true);
    try {
      await projectsApi.createTask(id, form);
      toast.success('Task created');
      setTaskFormOpen(false);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTaskFormLoading(false);
    }
  }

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
    if (!deleteTask) return;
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

  function openEditTask(task) {
    setEditTask(task);
    setTaskFormOpen(true);
  }

  if (loading) return <PageSpinner />;

  const completionPct =
    project.task_count > 0
      ? Math.round((project.completed_count / project.task_count) * 100)
      : 0;

  return (
    <div className="max-w-5xl space-y-6">
      {/* Project header */}
      <div className="card">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-gray-900">{project.name}</h2>
              <StatusBadge status={project.status} />
            </div>
            {project.description && (
              <p className="text-sm text-gray-500">{project.description}</p>
            )}
          </div>
          {isAdmin && (
            <button
              className="btn-primary shrink-0"
              onClick={() => { setEditTask(null); setTaskFormOpen(true); }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Task
            </button>
          )}
        </div>

        {/* Progress */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>{project.completed_count || 0} / {project.task_count || 0} tasks completed</span>
            <span className="font-medium">{completionPct}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {['tasks', 'members'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              tab === t
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t} {t === 'tasks' ? `(${project.task_count || 0})` : `(${members.length})`}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="space-y-4">
          <TaskFilters filters={taskFilters} onChange={(f) => setTaskFilters({ ...f, page: 1 })} />

          {tasks.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-sm text-gray-400">No tasks match your filters.</p>
              {isAdmin && (
                <button className="btn-primary mt-4" onClick={() => setTaskFormOpen(true)}>
                  Create first task
                </button>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  canEdit={isAdmin}
                  onEdit={openEditTask}
                  onDelete={setDeleteTask}
                />
              ))}
            </div>
          )}

          {taskMeta && taskMeta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                className="btn-secondary"
                disabled={!taskMeta.hasPrevPage}
                onClick={() => setTaskFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {taskMeta.page} of {taskMeta.totalPages}
              </span>
              <button
                className="btn-secondary"
                disabled={!taskMeta.hasNextPage}
                onClick={() => setTaskFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.map((m) => (
            <div key={m.id} className="card flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold shrink-0">
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{m.name}</p>
                <p className="text-xs text-gray-500 truncate">{m.email}</p>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 capitalize">
                {m.role}
              </span>
            </div>
          ))}
        </div>
      )}

      <TaskForm
        open={taskFormOpen}
        onClose={() => { setTaskFormOpen(false); setEditTask(null); }}
        onSubmit={editTask ? handleUpdateTask : handleCreateTask}
        initial={editTask}
        members={members}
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
