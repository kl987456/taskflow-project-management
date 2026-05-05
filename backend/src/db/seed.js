require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query, pool } = require('../config/database');

const BCRYPT_ROUNDS = 12;
const PASSWORD = 'Password123!';

async function seed() {
  console.log('Seeding database...');

  const hash = await bcrypt.hash(PASSWORD, BCRYPT_ROUNDS);

  // ── Users ──────────────────────────────────────────────────────────────────
  const users = [
    { name: 'Alice Johnson', email: 'alice@taskflow.dev', role: 'admin' },
    { name: 'Bob Smith',     email: 'bob@taskflow.dev',   role: 'member' },
    { name: 'Carol White',   email: 'carol@taskflow.dev', role: 'member' },
    { name: 'David Brown',   email: 'david@taskflow.dev', role: 'member' },
  ];

  const userIds = {};
  for (const u of users) {
    const res = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [u.name, u.email, hash, u.role]
    );
    userIds[u.email] = res.rows[0].id;
  }

  const alice = userIds['alice@taskflow.dev'];
  const bob   = userIds['bob@taskflow.dev'];
  const carol = userIds['carol@taskflow.dev'];
  const david = userIds['david@taskflow.dev'];

  // ── Projects ───────────────────────────────────────────────────────────────
  async function upsertProject(name, description, status, ownerId) {
    const res = await query(
      `INSERT INTO projects (name, description, status, owner_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [name, description, status, ownerId]
    );
    if (res.rowCount > 0) return res.rows[0].id;
    const existing = await query('SELECT id FROM projects WHERE name = $1 AND owner_id = $2', [name, ownerId]);
    return existing.rows[0].id;
  }

  const websiteId = await upsertProject(
    'Website Redesign',
    'Full redesign of the company website with modern UI and improved UX.',
    'active', alice
  );
  const mobileId = await upsertProject(
    'Mobile App v2',
    'Second major release of the mobile app with offline support and push notifications.',
    'active', alice
  );
  const apiId = await upsertProject(
    'API Integration',
    'Integrate third-party payment and analytics APIs into the platform.',
    'completed', bob
  );

  // ── Project Members ────────────────────────────────────────────────────────
  const memberships = [
    { project: websiteId, user: alice, role: 'admin' },
    { project: websiteId, user: bob,   role: 'member' },
    { project: websiteId, user: carol, role: 'member' },
    { project: mobileId,  user: alice, role: 'admin' },
    { project: mobileId,  user: carol, role: 'member' },
    { project: mobileId,  user: david, role: 'member' },
    { project: apiId,     user: bob,   role: 'admin' },
    { project: apiId,     user: david, role: 'member' },
  ];

  for (const m of memberships) {
    await query(
      `INSERT INTO project_members (project_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (project_id, user_id) DO NOTHING`,
      [m.project, m.user, m.role]
    );
  }

  // ── Tasks ──────────────────────────────────────────────────────────────────
  const tasks = [
    // Website Redesign
    { title: 'Design homepage mockup',         desc: 'Create Figma mockup for the new homepage.',         status: 'completed',  priority: 'high',   project: websiteId, assignee: carol, creator: alice, due: '2026-04-10' },
    { title: 'Implement responsive navbar',    desc: 'Build mobile-friendly navigation component.',       status: 'completed',  priority: 'high',   project: websiteId, assignee: bob,   creator: alice, due: '2026-04-20' },
    { title: 'Write hero section copy',        desc: 'Draft marketing copy for the homepage hero.',       status: 'in_progress',priority: 'medium', project: websiteId, assignee: carol, creator: alice, due: '2026-05-15' },
    { title: 'SEO meta tag audit',             desc: 'Review and update meta tags across all pages.',     status: 'pending',    priority: 'low',    project: websiteId, assignee: bob,   creator: alice, due: '2026-05-30' },
    { title: 'Integrate contact form',         desc: 'Wire up the contact form to the email service.',    status: 'in_progress',priority: 'medium', project: websiteId, assignee: bob,   creator: alice, due: '2026-05-20' },
    { title: 'Cross-browser QA testing',       desc: 'Test on Chrome, Firefox, Safari, and Edge.',        status: 'pending',    priority: 'high',   project: websiteId, assignee: carol, creator: alice, due: '2026-06-05' },

    // Mobile App v2
    { title: 'Define offline sync strategy',   desc: 'Document how data syncs when reconnected.',         status: 'completed',  priority: 'high',   project: mobileId, assignee: david, creator: alice, due: '2026-03-25' },
    { title: 'Set up push notification service', desc: 'Integrate FCM for Android and APNs for iOS.',    status: 'completed',  priority: 'high',   project: mobileId, assignee: carol, creator: alice, due: '2026-04-05' },
    { title: 'Build offline task queue',        desc: 'Store mutations locally and replay on reconnect.', status: 'in_progress',priority: 'high',   project: mobileId, assignee: david, creator: alice, due: '2026-05-18' },
    { title: 'Design notification preferences', desc: 'UI for users to manage notification settings.',    status: 'pending',    priority: 'medium', project: mobileId, assignee: carol, creator: alice, due: '2026-05-25' },
    { title: 'Performance profiling',           desc: 'Profile startup time and reduce to under 2s.',     status: 'pending',    priority: 'medium', project: mobileId, assignee: david, creator: alice, due: '2026-06-10' },

    // API Integration
    { title: 'Stripe payment integration',     desc: 'Add Stripe checkout and webhook handling.',         status: 'completed',  priority: 'high',   project: apiId, assignee: bob,   creator: bob, due: '2026-03-01' },
    { title: 'Analytics event tracking',       desc: 'Send key events to the analytics platform.',       status: 'completed',  priority: 'medium', project: apiId, assignee: david, creator: bob, due: '2026-03-10' },
    { title: 'API error handling & retries',   desc: 'Implement exponential backoff for failed calls.',   status: 'completed',  priority: 'high',   project: apiId, assignee: bob,   creator: bob, due: '2026-03-15' },
    { title: 'Write integration test suite',   desc: 'Cover all third-party API calls with mocked tests.',status: 'completed',  priority: 'medium', project: apiId, assignee: david, creator: bob, due: '2026-03-20' },
  ];

  for (const t of tasks) {
    await query(
      `INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, created_by, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT DO NOTHING`,
      [t.title, t.desc, t.status, t.priority, t.project, t.assignee, t.creator, t.due]
    );
  }

  await pool.end();
  console.log('Seed complete.');
  console.log('\nDemo accounts (all passwords: Password123!)');
  console.log('  alice@taskflow.dev  — Admin');
  console.log('  bob@taskflow.dev    — Member');
  console.log('  carol@taskflow.dev  — Member');
  console.log('  david@taskflow.dev  — Member');
}

seed().catch(err => { console.error(err); process.exit(1); });
