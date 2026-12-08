import express from 'express';
import supabase from '../db/supabaseClient.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { isValidUuid } from '../utils/validation.js';

const router = express.Router();

// Get notifications for current logged in user
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (req.user.role === 'gestor') {
      query = query.or(`user_id.eq.${req.user.id},user_id.is.null`);
    } else {
      query = query.eq('user_id', req.user.id);
    }

    const { data: notifications, error } = await query;
    if (error) throw error;

    const list = notifications || [];
    const unreadCount = list.filter((n) => !n.read).length;

    return res.json({
      notifications: list,
      unreadCount,
    });
  } catch (error) {
    console.error('[GET NOTIFICATIONS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar notificações' });
  }
});

// Mark single or all notifications as read (scoped to authenticated user)
router.post('/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.body;
    if (id) {
      if (!isValidUuid(id)) {
        return res.status(400).json({ error: 'ID de notificação inválido' });
      }
      let query = supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);

      if (req.user.role === 'gestor') {
        query = query.or(`user_id.eq.${req.user.id},user_id.is.null`);
      } else {
        query = query.eq('user_id', req.user.id);
      }

      const { error } = await query;
      if (error) throw error;
    } else if (req.user.role === 'gestor') {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .or(`user_id.eq.${req.user.id},user_id.is.null`);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', req.user.id);
      if (error) throw error;
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('[MARK READ ERROR]', error);
    return res.status(500).json({ error: 'Erro ao marcar notificações como lidas' });
  }
});

export default router;
