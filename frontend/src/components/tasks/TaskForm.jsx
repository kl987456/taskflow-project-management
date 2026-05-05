import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Spinner from '../common/Spinner';

const defaultForm = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  assigneeId: '',
  dueDate: '',
};

export default function TaskForm({ open, onClose, onSubmit, initial, members = [], loading }) {
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              title:       initial.title       || '',
              description: initial.description || '',
              status:      initial.status       || 'pending',
              priority:    initial.priority     || 'medium',
              assigneeId:  initial.assignee_id  || '',
              dueDate:     initial.due_date     ? initial.due_date.split('T')[0] : '',
            }
          : defaultForm
      );
    }
  }, [open, initial]);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      assigneeId: form.assigneeId || null,
      dueDate:    form.dueDate    || null,
    };
    onSubmit(payload);
  }

  const isEdit = Boolean(initial);

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Task' : 'Create Task'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title *</label>
          <input
            className="input"
            value={form.title}
            onChange={set('title')}
            placeholder="e.g. Implement login flow"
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
            placeholder="Optional details…"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={set('status')}>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Assignee</label>
            <select className="input" value={form.assigneeId} onChange={set('assigneeId')}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Due Date</label>
            <input
              type="date"
              className="input"
              value={form.dueDate}
              onChange={set('dueDate')}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading || !form.title.trim()}>
            {loading ? <Spinner size="sm" /> : null}
            {isEdit ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
