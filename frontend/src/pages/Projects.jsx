import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { projectsApi } from '../api/projects';
import { useAuth } from '../context/AuthContext';
import ProjectCard from '../components/projects/ProjectCard';
import ProjectForm from '../components/projects/ProjectForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { PageSpinner } from '../components/common/Spinner';

export default function Projects() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState({ search: '', status: '', page: 1 });

  const [formOpen, setFormOpen]     = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const [deleteTarget, setDeleteTarget]   = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await projectsApi.list(filters);
      setProjects(data.data);
      setMeta(data.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  async function handleCreate(form) {
    setFormLoading(true);
    try {
      await projectsApi.create(form);
      toast.success('Project created');
      setFormOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleUpdate(form) {
    if (!editTarget) return;
    setFormLoading(true);
    try {
      await projectsApi.update(editTarget.id, form);
      toast.success('Project updated');
      setFormOpen(false);
      setEditTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await projectsApi.delete(deleteTarget.id);
      toast.success('Project deleted');
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Projects</h2>
          {meta && <p className="text-sm text-gray-500">{meta.total} project{meta.total !== 1 ? 's' : ''}</p>}
        </div>
        {isAdmin && (
          <button className="btn-primary" onClick={() => { setEditTarget(null); setFormOpen(true); }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input w-52"
          placeholder="Search projects…"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
        />
        <select
          className="input w-36"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
        {(filters.search || filters.status) && (
          <button
            className="text-sm text-brand-600 hover:underline"
            onClick={() => setFilters({ search: '', status: '', page: 1 })}
          >
            Clear
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <PageSpinner />
      ) : projects.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400 text-sm">No projects found.</p>
          {isAdmin && (
            <button className="btn-primary mt-4" onClick={() => setFormOpen(true)}>
              Create your first project
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              isAdmin={isAdmin}
              onEdit={(p) => { setEditTarget(p); setFormOpen(true); }}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            className="btn-secondary"
            disabled={!meta.hasPrevPage}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            className="btn-secondary"
            disabled={!meta.hasNextPage}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      <ProjectForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditTarget(null); }}
        onSubmit={editTarget ? handleUpdate : handleCreate}
        initial={editTarget}
        loading={formLoading}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All tasks inside will also be deleted. This cannot be undone.`}
      />
    </div>
  );
}
