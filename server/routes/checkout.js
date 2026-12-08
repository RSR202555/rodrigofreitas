import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database.js';
import { createCheckoutPreference } from '../services/mercadoPagoService.js';
import { processApprovedPayment } from './webhooks.js';
import supabaseSync from '../services/supabaseSyncService.js';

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
    let student = db.prepare('SELECT * FROM students WHERE email = ?').get(cleanEmail);

    if (!student) {
      const studentId = uuidv4();
      const accessToken = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');

      db.prepare(`
        INSERT INTO students (id, name, email, phone, cpf, status, access_active, access_token, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'AGUARDANDO_PAGAMENTO', 1, ?, ?, ?)
      `).run(studentId, name.trim(), cleanEmail, cleanPhone, cleanCpf, accessToken, now, now);

      student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    } else {
      // Update phone or CPF if provided
      db.prepare(`
        UPDATE students
        SET name = ?, phone = COALESCE(?, phone), cpf = COALESCE(?, cpf), updated_at = ?
        WHERE id = ?
      `).run(name.trim(), cleanPhone || null, cleanCpf || null, now, student.id);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(student.id);
    }

    // Create Order
    const orderId = uuidv4();
    db.prepare(`
      INSERT INTO orders (id, student_id, plan_id, plan_name, amount, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(orderId, student.id, plan.id, plan.name, plan.amount, now, now);

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

    // Call Mercado Pago preference builder
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const preference = await createCheckoutPreference({
      order,
      student,
      planName: plan.name,
      amount: plan.amount,
      clientUrl,
    });

    if (preference.preferenceId) {
      db.prepare('UPDATE orders SET mp_preference_id = ? WHERE id = ?').run(preference.preferenceId, order.id);
      order.mp_preference_id = preference.preferenceId;
    }

    // Sync with Supabase cloud
    supabaseSync.upsertStudent(student);
    supabaseSync.upsertOrder(order);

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
    return res.status(500).json({ error: 'Erro ao criar pedido e preferência de pagamento' });
  }
});

// Get Order Details
router.get('/order/:orderId', (req, res) => {
  try {
    const { orderId } = req.params;
    const order = db.prepare(`
      SELECT o.*, s.name as student_name, s.email as student_email, s.phone as student_phone, 
             s.access_token, s.status as student_status
      FROM orders o
      JOIN students s ON o.student_id = s.id
      WHERE o.id = ?
    `).get(orderId);

    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1').get(orderId);

    return res.json({
      order,
      payment,
    });
  } catch (error) {
    console.error('[GET ORDER ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
});

// Simulator endpoint for testing approved payments in local dev
router.post('/simulate-payment', (req, res) => {
  try {
    const { orderId, paymentMethod = 'pix' } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'orderId é obrigatório' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(order.student_id);
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const simPaymentId = `sim_pay_${Date.now()}`;
    const result = processApprovedPayment({
      orderId: order.id,
      studentId: student.id,
      mpPaymentId: simPaymentId,
      paymentMethod,
      amount: order.amount,
      rawData: JSON.stringify({ mode: 'simulation_dev', timestamp: new Date().toISOString() }),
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
