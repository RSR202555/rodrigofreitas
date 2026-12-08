import express from 'express';
import supabase from '../db/supabaseClient.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';

const router = express.Router();

// List all payments / transactions with filters
router.get('/', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = supabase
      .from('payments')
      .select('*, orders(plan_name, plan_id), students(name, email, phone)')
      .order('created_at', { ascending: false });

    if (status && status !== 'todos') {
      query = query.eq('status', status);
    }

    const [{ data: paymentsRaw, error }, { data: approvedRows }, { count: countPending }] = await Promise.all([
      query,
      supabase.from('payments').select('amount').eq('status', 'approved'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);

    if (error) throw error;

    const searchTerm = search && String(search).trim() !== '' ? String(search).trim().toLowerCase() : null;

    const payments = (paymentsRaw || [])
      .map((p) => {
        const { orders: ord, students: st, ...rest } = p;
        return {
          ...rest,
          plan_name: ord?.plan_name || null,
          plan_id: ord?.plan_id || null,
          student_name: st?.name || null,
          student_email: st?.email || null,
          student_phone: st?.phone || null,
        };
      })
      .filter((p) => {
        if (!searchTerm) return true;
        return (
          (p.student_name || '').toLowerCase().includes(searchTerm) ||
          (p.student_email || '').toLowerCase().includes(searchTerm) ||
          (p.mp_payment_id || '').toLowerCase().includes(searchTerm)
        );
      });

    const approvedList = approvedRows || [];
    const totalApproved = approvedList.reduce((acc, p) => acc + Number(p.amount || 0), 0);

    return res.json({
      payments,
      summary: {
        totalApproved,
        countApproved: approvedList.length,
        countPending: countPending || 0,
      },
    });
  } catch (error) {
    console.error('[GET PAYMENTS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar pagamentos' });
  }
});

export default router;
