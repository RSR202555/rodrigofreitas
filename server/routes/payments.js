import express from 'express';
import db from '../db/database.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';

const router = express.Router();

// List all payments / transactions with filters
router.get('/', authenticateToken, requireGestor, (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT p.*, o.plan_name, o.plan_id, s.name as student_name, s.email as student_email, s.phone as student_phone
      FROM payments p
      LEFT JOIN orders o ON p.order_id = o.id
      LEFT JOIN students s ON p.student_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'todos') {
      query += ` AND p.status = ?`;
      params.push(status);
    }

    if (search && search.trim() !== '') {
      query += ` AND (s.name LIKE ? OR s.email LIKE ? OR p.mp_payment_id LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY p.created_at DESC`;

    const payments = db.prepare(query).all(...params);

    // Financial totals
    const totalApproved = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'approved'").get().total;
    const countApproved = db.prepare("SELECT COUNT(*) as count FROM payments WHERE status = 'approved'").get().count;
    const countPending = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get().count;

    return res.json({
      payments,
      summary: {
        totalApproved,
        countApproved,
        countPending,
      },
    });
  } catch (error) {
    console.error('[GET PAYMENTS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar pagamentos' });
  }
});

export default router;
