import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { dashboardApi } from '../api/dashboard';
import { useAuth } from '../context/AuthContext';
import { PageSpinner } from '../components/common/Spinner';
import { PriorityBadge } from '../components/common/Badge';

function StatCard({ label, value, sub, color }) {
  const colors = {
    blue:   'bg-blue-50   text-blue-600',
    green:  'bg-green-50  text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red:    'bg-red-50    text-red-600',
  };
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colors[color]}`}>
        <span className="text-xl font-bold">{value}</span>
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        {sub && <p className="text-xs text-gray-500">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats]     = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardApi.stats(), dashboardApi.activity()])
      .then(([statsRes, activityRes]) => {
        setStats(statsRes.data);
        setActivity(activityRes.data.activity);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;

  const ACTION_LABELS = {
    created:       'created',
    updated:       'updated',
    deleted:       'deleted',
    added_member:  'added a member to',
    removed_member:'removed a member from',
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Good {getGreeting()}, {user.name.split(' ')[0]}
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">Here's what's happening on your team.</p>
      </div>

      {/* Task stats */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Tasks</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Tasks"   value={stats.tasks.total}      color="blue"   />
          <StatCard label="In Progress"   value={stats.tasks.inProgress} color="yellow" />
          <StatCard label="Completed"     value={stats.tasks.completed}  color="green"  />
          <StatCard label="Overdue"       value={stats.tasks.overdue}    color="red"    />
        </div>
      </div>

      {/* Project stats */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Projects</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Total Projects" value={stats.projects.total}     color="blue"  />
          <StatCard label="Active"          value={stats.projects.active}    color="green" />
          <StatCard label="Completed"       value={stats.projects.completed} color="yellow"/>
          {user.role === 'admin' && stats.memberCount !== null && (
            <StatCard label="Team Members" value={stats.memberCount} color="blue" />
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Overdue tasks */}
        <div className="card">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
            Overdue Tasks
          </h3>
          {stats.overdueTasks.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No overdue tasks — nice work!</p>
          ) : (
            <div className="space-y-3">
              {stats.overdueTasks.map((t) => (
                <div key={t.id} className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{t.title}</p>
                    <p className="text-xs text-gray-500">{t.project_name}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <span className="text-xs text-red-500">
                      {format(parseISO(t.due_date), 'MMM d')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity feed */}
        <div className="card">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-500 inline-block" />
            Recent Activity
          </h3>
          {activity.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {activity.map((a) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
                    {a.user_name?.charAt(0).toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 leading-snug">
                      <span className="font-medium">{a.user_name}</span>{' '}
                      {ACTION_LABELS[a.action] || a.action}{' '}
                      <span className="text-gray-500">{a.entity_type}</span>
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {format(parseISO(a.created_at), 'MMM d, h:mm a')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
