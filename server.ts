import express from 'express';
import { createServer as createViteServer } from 'vite';
import db from './src/db.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Users
  app.get('/api/users', (req, res) => {
    const users = db.prepare('SELECT * FROM users').all();
    res.json(users);
  });

  // Login simulation (get user by id)
  app.get('/api/users/:id', (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  });

  // Projects
  app.get('/api/projects', (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId required' });

    const user = db.prepare('SELECT role FROM users WHERE id = ?').get(userId) as any;
    if (!user) return res.status(404).json({ error: 'User not found' });

    let projects;
    if (user.role === 'PROJECT_MANAGER') {
      projects = db.prepare('SELECT * FROM projects WHERE manager_id = ? ORDER BY created_at DESC').all(userId);
    } else {
      projects = db.prepare(`
        SELECT p.* FROM projects p
        JOIN project_members pm ON p.id = pm.project_id
        WHERE pm.user_id = ?
        ORDER BY p.created_at DESC
      `).all(userId);
    }
    
    // Add member count and idea count
    projects.forEach((p: any) => {
      p.memberCount = db.prepare('SELECT COUNT(*) as count FROM project_members WHERE project_id = ?').get(p.id).count;
      p.ideaCount = db.prepare('SELECT COUNT(*) as count FROM ideas WHERE project_id = ?').get(p.id).count;
    });

    res.json(projects);
  });

  app.get('/api/projects/:id', (req, res) => {
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    project.manager = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(project.manager_id);
    project.members = db.prepare(`
      SELECT u.id, u.name, u.email FROM users u
      JOIN project_members pm ON u.id = pm.user_id
      WHERE pm.project_id = ?
    `).all(project.id);

    res.json(project);
  });

  app.post('/api/projects', (req, res) => {
    const { title, description, manager_id, member_ids } = req.body;
    
    const insertProject = db.prepare('INSERT INTO projects (title, description, manager_id) VALUES (?, ?, ?)');
    const insertMember = db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)');
    const insertNotification = db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)');

    const transaction = db.transaction(() => {
      const info = insertProject.run(title, description, manager_id);
      const projectId = info.lastInsertRowid;

      if (member_ids && Array.isArray(member_ids)) {
        for (const memberId of member_ids) {
          insertMember.run(projectId, memberId);
          insertNotification.run(memberId, `You have been added to a new project: "${title}"`);
        }
      }
      return projectId;
    });

    try {
      const projectId = transaction();
      res.status(201).json({ id: projectId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Ideas
  app.get('/api/projects/:id/ideas', (req, res) => {
    const ideas = db.prepare(`
      SELECT i.*, u.name as author_name 
      FROM ideas i
      JOIN users u ON i.author_id = u.id
      WHERE i.project_id = ?
      ORDER BY i.created_at DESC
    `).all(req.params.id);
    res.json(ideas);
  });

  app.post('/api/projects/:id/ideas', (req, res) => {
    const projectId = req.params.id;
    const { author_id, title, description } = req.body;

    const insertIdea = db.prepare('INSERT INTO ideas (project_id, author_id, title, description) VALUES (?, ?, ?, ?)');
    const insertNotification = db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)');

    const transaction = db.transaction(() => {
      const info = insertIdea.run(projectId, author_id, title, description);
      
      // Notify manager
      const project = db.prepare('SELECT manager_id, title FROM projects WHERE id = ?').get(projectId) as any;
      const author = db.prepare('SELECT name FROM users WHERE id = ?').get(author_id) as any;
      
      insertNotification.run(project.manager_id, `New idea submitted in "${project.title}" by ${author.name}: "${title}"`);
      
      return info.lastInsertRowid;
    });

    try {
      const ideaId = transaction();
      res.status(201).json({ id: ideaId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/ideas/:id/status', (req, res) => {
    const ideaId = req.params.id;
    const { status, rejection_reason } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updateIdea = db.prepare('UPDATE ideas SET status = ?, rejection_reason = ? WHERE id = ?');
    const insertNotification = db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)');

    const transaction = db.transaction(() => {
      updateIdea.run(status, rejection_reason || null, ideaId);
      
      const idea = db.prepare('SELECT author_id, title, project_id FROM ideas WHERE id = ?').get(ideaId) as any;
      const project = db.prepare('SELECT title FROM projects WHERE id = ?').get(idea.project_id) as any;
      
      const statusMsg = status === 'APPROVED' ? 'approved' : 'rejected';
      insertNotification.run(idea.author_id, `Your idea "${idea.title}" in "${project.title}" was ${statusMsg}.`);
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Notifications
  app.get('/api/notifications', (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId required' });

    const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json(notifications);
  });

  app.put('/api/notifications/:id/read', (req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
