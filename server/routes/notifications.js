import express from 'express';
import db from '../db/database.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get notifications for current logged in user
router.get('/', authenticateToken, (req, res) => {
  try {
    const notifications = db.prepare(`
      SELECT * FROM notifications 
      WHERE user_id = ? OR (user_id IS NULL AND ? = 'gestor')
      ORDER BY created_at DESC 
      LIMIT 20
    `).all(req.user.id, req.user.role);

    const unreadCount = db.prepare(`
      SELECT COUNT(*) as count FROM notifications 
      WHERE (user_id = ? OR (user_id IS NULL AND ? = 'gestor')) AND read = 0
    `).get(req.user.id, req.user.role).count;

    return res.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('[GET NOTIFICATIONS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar notificações' });
  }
});

// Mark single or all notifications as read
router.post('/read', authenticateToken, (req, res) => {
  try {
    const { id } = req.body;
    if (id) {
      db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(id);
    } else {
      db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ? OR (user_id IS NULL AND ? = 'gestor')").run(req.user.id, req.user.role);
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('[MARK READ ERROR]', error);
    return res.status(500).json({ error: 'Erro ao marcar notificações como lidas' });
  }
});

export default router;
