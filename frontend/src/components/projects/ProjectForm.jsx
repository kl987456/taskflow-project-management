import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Spinner from '../common/Spinner';

const defaultForm = { name: '', description: '', status: 'active' };

export default function ProjectForm({ open, onClose, onSubmit, initial, loading }) {
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? { name: initial.name, description: initial.description || '', status: initial.status }
          : defaultForm
      );
    }
  }, [open, initial]);

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Project' : 'New Project'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Project Name *</label>
          <input
            className="input"
            value={form.name}
            onChange={set('name')}
            placeholder="e.g. Mobile App Redesign"
            required
          />
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input resize-none"
            rows={3}
            value={form.description}
            onChange={set('description')}
            placeholder="What is this project about?"
          />
        </div>

        <div>
          <label className="label">Status</label>
          <select className="input" value={form.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading || !form.name.trim()}>
            {loading ? <Spinner size="sm" /> : null}
            {initial ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
