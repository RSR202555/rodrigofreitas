import express from 'express';
import supabase from '../db/supabaseClient.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', authenticateToken, requireGestor, async (req, res) => {
  try {
    const [
      { count: totalStudents },
      { count: activeStudents },
      { count: waitingAnamnesis },
      { count: receivedAnamnesis },
      { count: waitingProtocol },
      { count: publishedProtocols },
      { data: approvedPayments },
      { count: pendingOrdersCount },
      { data: recentOrdersRaw },
      { data: pendingStudentsRaw },
    ] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('status', 'CONSULTORIA_ATIVA'),
      supabase.from('students').select('id', { count: 'exact', head: true }).in('status', ['AGUARDANDO_ANAMNESE', 'ANAMNESE_EM_ANDAMENTO']),
      supabase.from('anamneses').select('id', { count: 'exact', head: true }).eq('status', 'enviada'),
      supabase.from('students').select('id', { count: 'exact', head: true }).in('status', ['AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO']),
      supabase.from('protocols').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('payments').select('amount').eq('status', 'approved'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase
        .from('orders')
        .select('id, plan_name, amount, status, created_at, students(name, email)')
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('students')
        .select('id, name, email, status, updated_at, anamneses(submitted_at)')
        .in('status', ['AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO'])
        .order('updated_at', { ascending: true })
        .limit(5),
    ]);

    const approvedList = approvedPayments || [];
    const totalRevenue = approvedList.reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const approvedPaymentsCount = approvedList.length;

    const recentOrders = (recentOrdersRaw || []).map((o) => ({
      id: o.id,
      plan_name: o.plan_name,
      amount: o.amount,
      status: o.status,
      created_at: o.created_at,
      student_name: o.students?.name || '',
      student_email: o.students?.email || '',
    }));

    const pendingActions = (pendingStudentsRaw || []).map((s) => {
      const anamList = Array.isArray(s.anamneses) ? s.anamneses : s.anamneses ? [s.anamneses] : [];
      return {
        id: s.id,
        name: s.name,
        email: s.email,
        status: s.status,
        updated_at: s.updated_at,
        submitted_at: anamList[0]?.submitted_at || null,
      };
    });

    return res.json({
      stats: {
        totalStudents: totalStudents || 0,
        activeStudents: activeStudents || 0,
        waitingAnamnesis: waitingAnamnesis || 0,
        receivedAnamnesis: receivedAnamnesis || 0,
        waitingProtocol: waitingProtocol || 0,
        publishedProtocols: publishedProtocols || 0,
        totalRevenue,
        approvedPaymentsCount,
        pendingOrdersCount: pendingOrdersCount || 0,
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
