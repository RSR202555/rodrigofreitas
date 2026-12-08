import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import supabase, { getClientUrl } from '../db/supabaseClient.js';
import { createCheckoutPreference } from '../services/mercadoPagoService.js';
import { processApprovedPayment } from './webhooks.js';

const router = express.Router();

const PLANS = {
  trimestral: { id: 'trimestral', name: 'Consultoria Trimestral', amount: 627.00, period: 'Acompanhamento de 3 meses' },
  semestral: { id: 'semestral', name: 'Consultoria Semestral (Mais Escolhido)', amount: 927.00, period: 'Acompanhamento de 6 meses' },
  anual: { id: 'anual', name: 'Mentoria Anual', amount: 1397.00, period: 'Acompanhamento de 12 meses' },
};

// Create Order and Mercado Pago Preference
router.post('/create-order', async (req, res) => {
  try {
    const { name, email, phone, cpf, planId } = req.body;

    if (!name || !email || !planId) {
      return res.status(400).json({ error: 'Nome, e-mail e plano são obrigatórios' });
    }

    const plan = PLANS[planId];
    if (!plan) {
      return res.status(400).json({ error: 'Plano selecionado inválido' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = (phone || '').trim();
    const cleanCpf = (cpf || '').trim();
    const now = new Date().toISOString();

    // Check if student already exists
    let { data: student, error: findErr } = await supabase
      .from('students')
      .select('*')
      .eq('email', cleanEmail)
      .limit(1)
      .maybeSingle();

    if (findErr) throw findErr;

    if (!student) {
      const studentId = uuidv4();
      const accessToken = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');

      const { data: insertedStudent, error: insertErr } = await supabase
        .from('students')
        .insert({
          id: studentId,
          name: name.trim(),
          email: cleanEmail,
          phone: cleanPhone || null,
          cpf: cleanCpf || null,
          status: 'AGUARDANDO_PAGAMENTO',
          access_active: true,
          access_token: accessToken,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();

      if (insertErr) throw insertErr;
      student = insertedStudent;
    } else {
      const { data: updatedStudent, error: updateErr } = await supabase
        .from('students')
        .update({
          name: name.trim(),
          phone: cleanPhone || student.phone || null,
          cpf: cleanCpf || student.cpf || null,
          updated_at: now,
        })
        .eq('id', student.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      student = updatedStudent;
    }

    // Create Order
    const orderId = uuidv4();
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        id: orderId,
        student_id: student.id,
        plan_id: plan.id,
        plan_name: plan.name,
        amount: plan.amount,
        status: 'pending',
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single();

    if (orderErr) throw orderErr;

    // Call Mercado Pago preference builder
    const clientUrl = getClientUrl(req);
    const preference = await createCheckoutPreference({
      order,
      student,
      planName: plan.name,
      amount: plan.amount,
      clientUrl,
    });

    if (preference.preferenceId) {
      await supabase
        .from('orders')
        .update({ mp_preference_id: preference.preferenceId, updated_at: new Date().toISOString() })
        .eq('id', order.id);
      order.mp_preference_id = preference.preferenceId;
    }

    return res.json({
      orderId: order.id,
      studentId: student.id,
      plan: plan.name,
      amount: plan.amount,
      preferenceId: preference.preferenceId,
      checkoutUrl: preference.initPoint,
      sandboxUrl: preference.sandboxInitPoint,
      mode: preference.mode,
    });
  } catch (error) {
    console.error('[CREATE ORDER ERROR]', error);
    return res.status(500).json({ error: error.message || 'Erro ao criar pedido e preferência de pagamento' });
  }
});

// Get Order Details
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { data: order, error } = await supabase
      .from('orders')
      .select('*, students(name, email, phone, access_token, status)')
      .eq('id', orderId)
      .maybeSingle();

    if (error) throw error;
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    const { data: payment } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const studentInfo = order.students || {};
    const { students: _omit, ...orderFields } = order;

    return res.json({
      order: {
        ...orderFields,
        student_name: studentInfo.name || null,
        student_email: studentInfo.email || null,
        student_phone: studentInfo.phone || null,
        access_token: studentInfo.access_token || null,
        student_status: studentInfo.status || null,
      },
      payment: payment || null,
    });
  } catch (error) {
    console.error('[GET ORDER ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
});

// Simulator endpoint for testing approved payments
router.post('/simulate-payment', async (req, res) => {
  try {
    const { orderId, paymentMethod = 'pix' } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'orderId é obrigatório' });
    }

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr) throw orderErr;
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    const { data: student, error: studentErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', order.student_id)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const simPaymentId = `sim_pay_${Date.now()}`;
    const result = await processApprovedPayment({
      orderId: order.id,
      studentId: student.id,
      mpPaymentId: simPaymentId,
      paymentMethod,
      amount: order.amount,
      rawData: { mode: 'simulation_dev', timestamp: new Date().toISOString() },
    });

    return res.json({
      success: true,
      message: 'Pagamento aprovado simulado com sucesso!',
      orderId: order.id,
      studentId: student.id,
      accessToken: student.access_token,
      result,
    });
  } catch (error) {
    console.error('[SIMULATE PAYMENT ERROR]', error);
    return res.status(500).json({ error: 'Erro ao simular pagamento' });
  }
});

export default router;
