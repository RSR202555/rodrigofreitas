import express from 'express';
import db from '../db/database.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', authenticateToken, requireGestor, (req, res) => {
  try {
    const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students').get().count;
    const activeStudents = db.prepare("SELECT COUNT(*) as count FROM students WHERE status = 'CONSULTORIA_ATIVA'").get().count;
    const waitingAnamnesis = db.prepare("SELECT COUNT(*) as count FROM students WHERE status IN ('AGUARDANDO_ANAMNESE', 'ANAMNESE_EM_ANDAMENTO')").get().count;
    const receivedAnamnesis = db.prepare("SELECT COUNT(*) as count FROM anamneses WHERE status = 'enviada'").get().count;
    const waitingProtocol = db.prepare("SELECT COUNT(*) as count FROM students WHERE status IN ('AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO')").get().count;
    const publishedProtocols = db.prepare("SELECT COUNT(*) as count FROM protocols WHERE status = 'published'").get().count;

    const totalRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'approved'").get().total;
    const approvedPaymentsCount = db.prepare("SELECT COUNT(*) as count FROM payments WHERE status = 'approved'").get().count;
    const pendingOrdersCount = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get().count;

    // Recent Activity / Orders
    const recentOrders = db.prepare(`
      SELECT o.id, o.plan_name, o.amount, o.status, o.created_at, s.name as student_name, s.email as student_email
      FROM orders o
      JOIN students s ON o.student_id = s.id
      ORDER BY o.created_at DESC
      LIMIT 6
    `).all();

    // Urgent pending action items for the trainer
    const pendingActions = db.prepare(`
      SELECT s.id, s.name, s.email, s.status, s.updated_at, a.submitted_at
      FROM students s
      LEFT JOIN anamneses a ON s.id = a.student_id
      WHERE s.status IN ('AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO')
      ORDER BY s.updated_at ASC
      LIMIT 5
    `).all();

    return res.json({
      stats: {
        totalStudents,
        activeStudents,
        waitingAnamnesis,
        receivedAnamnesis,
        waitingProtocol,
        publishedProtocols,
        totalRevenue,
        approvedPaymentsCount,
        pendingOrdersCount,
      },
      recentOrders,
      pendingActions,
    });
  } catch (error) {
    console.error('[GET DASHBOARD STATS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar estatísticas do dashboard' });
  }
});

export default router;
