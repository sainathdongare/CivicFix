const express = require('express');
const { db, generateReferenceCode } = require('../config/db');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../data/resources');

const router = express.Router();

// GET /api/complaints/stats — Public dashboard summary counts & breakdowns
router.get('/stats', optionalAuth, (req, res) => {
  try {
    const scopeMine = req.query.mine === 'true' && req.user;
    const whereClause = scopeMine ? 'WHERE user_id = ?' : '';
    const params = scopeMine ? [req.user.id] : [];

    const totals = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM complaints
        ${whereClause}
      `)
      .get(...params);

    const byCategoryRows = db
      .prepare(`
        SELECT category, COUNT(*) AS count
        FROM complaints
        ${whereClause}
        GROUP BY category
      `)
      .all(...params);

    const categoryMap = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    for (const row of byCategoryRows) {
      categoryMap[row.category] = row.count;
    }

    const byStatusRows = db
      .prepare(`
        SELECT status, COUNT(*) AS count
        FROM complaints
        ${whereClause}
        GROUP BY status
      `)
      .all(...params);

    const statusMap = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    for (const row of byStatusRows) {
      statusMap[row.status] = row.count;
    }

    const byPriorityRows = db
      .prepare(`
        SELECT priority, COUNT(*) AS count
        FROM complaints
        ${whereClause}
        GROUP BY priority
      `)
      .all(...params);

    const priorityMap = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
    for (const row of byPriorityRows) {
      priorityMap[row.priority] = row.count;
    }

    const totalCount = totals.total || 0;
    const resolvedCount = totals.resolved || 0;

    return res.json({
      summary: {
        total: totalCount,
        pending: totals.pending || 0,
        inProgress: totals.in_progress || 0,
        resolved: resolvedCount,
        resolutionRate: totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0,
      },
      byCategory: CATEGORIES.map((category) => ({ category, count: categoryMap[category] })),
      byStatus: STATUSES.map((status) => ({ status, count: statusMap[status] })),
      byPriority: PRIORITIES.map((priority) => ({ priority, count: priorityMap[priority] })),
    });
  } catch (err) {
    console.error('Stats error:', err.message);
    return res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

// GET /api/complaints — Filterable list of complaints (public transparency view + mine filter)
router.get('/', optionalAuth, (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const category = String(req.query.category || '').trim();
    const status = String(req.query.status || '').trim();
    const priority = String(req.query.priority || '').trim();
    const search = String(req.query.search || '').trim();
    const mine = req.query.mine === 'true';

    if (category && category !== 'All') {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: 'Invalid category filter.' });
      }
      conditions.push('c.category = ?');
      params.push(category);
    }

    if (status && status !== 'All') {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status filter.' });
      }
      conditions.push('c.status = ?');
      params.push(status);
    }

    if (priority && priority !== 'All') {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: 'Invalid priority filter.' });
      }
      conditions.push('c.priority = ?');
      params.push(priority);
    }

    if (search) {
      conditions.push('(c.title LIKE ? OR c.location LIKE ? OR c.reference_code LIKE ? OR c.description LIKE ?)');
      const likeTerm = `%${search}%`;
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    if (mine) {
      if (!req.user) {
        return res.status(401).json({ error: 'Log in to view your submitted complaints.' });
      }
      conditions.push('c.user_id = ?');
      params.push(req.user.id);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 200);

    const complaints = db
      .prepare(`
        SELECT
          c.id,
          c.reference_code,
          c.user_id,
          c.title,
          c.category,
          c.location,
          c.description,
          c.priority,
          c.status,
          c.admin_notes,
          c.created_at,
          c.updated_at,
          u.name AS reporter_name,
          u.neighborhood AS reporter_neighborhood
        FROM complaints c
        JOIN users u ON u.id = c.user_id
        ${whereSql}
        ORDER BY datetime(c.created_at) DESC, c.id DESC
        LIMIT ?
      `)
      .all(...params, limit);

    return res.json({ complaints, count: complaints.length });
  } catch (err) {
    console.error('List complaints error:', err.message);
    return res.status(500).json({ error: 'Unable to fetch complaints.' });
  }
});

// GET /api/complaints/:id — Single complaint detail + status history
router.get('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const complaint = db
      .prepare(`
        SELECT
          c.*,
          u.name AS reporter_name,
          u.neighborhood AS reporter_neighborhood
        FROM complaints c
        JOIN users u ON u.id = c.user_id
        WHERE c.id = ?
      `)
      .get(id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const history = db
      .prepare(`
        SELECT id, status, note, updated_by, created_at
        FROM complaint_history
        WHERE complaint_id = ?
        ORDER BY datetime(created_at) ASC, id ASC
      `)
      .all(id);

    return res.json({ complaint, history });
  } catch (err) {
    console.error('Get complaint error:', err.message);
    return res.status(500).json({ error: 'Unable to load complaint details.' });
  }
});

// POST /api/complaints — Submit a new civic complaint (Authenticated Citizen or Admin)
router.post('/', authenticate, (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || '').trim();
    const location = String(req.body.location || '').trim();
    const description = String(req.body.description || '').trim();
    const priority = String(req.body.priority || 'Medium').trim();

    if (title.length < 5 || title.length > 140) {
      return res.status(400).json({ error: 'Title must be between 5 and 140 characters.' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Please select a valid complaint category.' });
    }
    if (location.length < 4 || location.length > 180) {
      return res.status(400).json({ error: 'Please provide a specific location or landmark (4–180 characters).' });
    }
    if (description.length < 15 || description.length > 1500) {
      return res.status(400).json({ error: 'Description must be between 15 and 1500 characters.' });
    }
    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Please select a valid priority level.' });
    }

    const referenceCode = generateReferenceCode();

    const result = db
      .prepare(`
        INSERT INTO complaints (reference_code, user_id, title, category, location, description, priority, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')
      `)
      .run(referenceCode, req.user.id, title, category, location, description, priority);

    const complaintId = Number(result.lastInsertRowid);

    db.prepare(`
      INSERT INTO complaint_history (complaint_id, status, note, updated_by)
      VALUES (?, 'Pending', 'Complaint submitted via CivicFix portal.', ?)
    `).run(complaintId, req.user.name);

    const created = db
      .prepare(`
        SELECT c.*, u.name AS reporter_name, u.neighborhood AS reporter_neighborhood
        FROM complaints c
        JOIN users u ON u.id = c.user_id
        WHERE c.id = ?
      `)
      .get(complaintId);

    return res.status(201).json({
      message: `Complaint submitted successfully (${referenceCode}).`,
      complaint: created,
    });
  } catch (err) {
    console.error('Create complaint error:', err.message);
    return res.status(500).json({ error: 'Unable to submit complaint. Please try again.' });
  }
});

// PATCH /api/complaints/:id/status — Update complaint status & optional admin notes (Admin only)
router.patch('/:id/status', authenticate, requireRole('admin'), (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const status = String(req.body.status || '').trim();
    const adminNotes = String(req.body.adminNotes || '').trim();

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status must be Pending, In Progress, or Resolved.' });
    }
    if (adminNotes.length > 600) {
      return res.status(400).json({ error: 'Admin note is too long (max 600 characters).' });
    }

    const existing = db.prepare('SELECT id, status, admin_notes FROM complaints WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const finalNotes = adminNotes || existing.admin_notes;

    db.prepare(`
      UPDATE complaints
      SET status = ?, admin_notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(status, finalNotes, id);

    const historyNote =
      adminNotes || `Status updated from ${existing.status} to ${status}.`;

    db.prepare(`
      INSERT INTO complaint_history (complaint_id, status, note, updated_by)
      VALUES (?, ?, ?, ?)
    `).run(id, status, historyNote, req.user.name);

    const updated = db
      .prepare(`
        SELECT c.*, u.name AS reporter_name, u.neighborhood AS reporter_neighborhood
        FROM complaints c
        JOIN users u ON u.id = c.user_id
        WHERE c.id = ?
      `)
      .get(id);

    const history = db
      .prepare(`
        SELECT id, status, note, updated_by, created_at
        FROM complaint_history
        WHERE complaint_id = ?
        ORDER BY datetime(created_at) ASC, id ASC
      `)
      .all(id);

    return res.json({
      message: `Status updated to "${status}".`,
      complaint: updated,
      history,
    });
  } catch (err) {
    console.error('Update status error:', err.message);
    return res.status(500).json({ error: 'Unable to update complaint status.' });
  }
});

// DELETE /api/complaints/:id — Admin or owner (when still Pending) can delete
router.delete('/:id', authenticate, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }

    const existing = db.prepare('SELECT id, user_id, status, reference_code FROM complaints WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwnerPending = existing.user_id === req.user.id && existing.status === 'Pending';

    if (!isAdmin && !isOwnerPending) {
      return res.status(403).json({
        error: 'Only admins or the submitting citizen (while status is Pending) can delete a complaint.',
      });
    }

    db.prepare('DELETE FROM complaints WHERE id = ?').run(id);
    return res.json({ message: `Complaint ${existing.reference_code} deleted.` });
  } catch (err) {
    console.error('Delete complaint error:', err.message);
    return res.status(500).json({ error: 'Unable to delete complaint.' });
  }
});

module.exports = router;

