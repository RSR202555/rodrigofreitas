import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database.js';
import { getPaymentDetails } from '../services/mercadoPagoService.js';
import supabaseSync from '../services/supabaseSyncService.js';

const router = express.Router();

/**
 * Core function to process and register an approved payment
 * Idempotent: safe against duplicate deliveries
 */
export function processApprovedPayment({ orderId, studentId, mpPaymentId, paymentMethod, amount, rawData }) {
  const now = new Date().toISOString();

  // 1. Idempotency check: see if payment was already recorded
  const existingPayment = db.prepare('SELECT id, status FROM payments WHERE mp_payment_id = ?').get(mpPaymentId);
  if (existingPayment) {
    console.log(`[PAYMENT IDEMPOTENCY] Pagamento ${mpPaymentId} já processado anteriormente.`);
    return { status: 'already_processed', paymentId: existingPayment.id };
  }

  // 2. Insert into payments table
  const paymentRecordId = uuidv4();
  db.prepare(`
    INSERT INTO payments (id, order_id, student_id, mp_payment_id, payment_method, status, amount, raw_data, created_at)
    VALUES (?, ?, ?, ?, ?, 'approved', ?, ?, ?)
  `).run(paymentRecordId, orderId, studentId, mpPaymentId, paymentMethod || 'pix', amount, rawData || null, now);

  // 3. Update order status
  db.prepare(`
    UPDATE orders 
    SET status = 'paid', mp_payment_id = ?, updated_at = ?
    WHERE id = ?
  `).run(mpPaymentId, now, orderId);

  // 4. Update student status to AGUARDANDO_ANAMNESE
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (student) {
    db.prepare(`
      UPDATE students
      SET status = 'AGUARDANDO_ANAMNESE', updated_at = ?
      WHERE id = ?
    `).run(now, studentId);

    // 5. Ensure an anamnesis record exists for this student
    const existingAnamnesis = db.prepare('SELECT id FROM anamneses WHERE student_id = ?').get(studentId);
    if (!existingAnamnesis) {
      const anamnesisId = uuidv4();
      db.prepare(`
        INSERT INTO anamneses (id, student_id, status, current_step, created_at, updated_at)
        VALUES (?, ?, 'aguardando', 1, ?, ?)
      `).run(anamnesisId, studentId, now, now);
    }

    // 6. Create internal notification for Gestor
    const admin = db.prepare("SELECT id FROM profiles WHERE role = 'gestor' LIMIT 1").get();
    const notifId = uuidv4();
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, read, metadata, created_at)
      VALUES (?, ?, ?, ?, 'payment_approved', 0, ?, ?)
    `).run(
      notifId,
      admin ? admin.id : null,
      'Pagamento Aprovado! 🎉',
      `O aluno ${student.name} concluiu o pagamento da consultoria no valor de R$ ${Number(amount).toFixed(2)}. Status atualizado para: Aguardando Anamnese.`,
      JSON.stringify({ studentId, orderId, mpPaymentId, amount }),
      now
    );

    // 7. Audit log
    const auditId = uuidv4();
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'PAYMENT_APPROVED', 'student', ?, ?, ?)
    `).run(
      auditId,
      student.user_id || 'system',
      studentId,
      JSON.stringify({ mpPaymentId, amount, paymentMethod }),
      now
    );

    // Sync payment, student and order with Supabase
    supabaseSync.insertPayment({
      id: paymentRecordId,
      order_id: orderId,
      student_id: studentId,
      mp_payment_id: mpPaymentId,
      payment_method: paymentMethod,
      status: 'approved',
      amount,
      raw_data: rawData,
    });
    supabaseSync.upsertStudent(db.prepare('SELECT * FROM students WHERE id = ?').get(studentId));
    supabaseSync.upsertOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId));
    if (existingAnamnesis) {
      supabaseSync.upsertAnamnesis(existingAnamnesis);
    }
  }

  return { status: 'success', paymentRecordId };
}

// Mercado Pago Webhook Handler
router.post('/mercadopago', async (req, res) => {
  try {
    const { action, type, data } = req.body;
    console.log('[MERCADO PAGO WEBHOOK] Notificação recebida:', { action, type, id: data ? data.id : null });

    // Handle payment notification
    const paymentId = (data && data.id) || req.query['data.id'] || req.query.id;
    const topic = type || req.body.topic || req.query.topic;

    if (topic === 'payment' || action === 'payment.created' || action === 'payment.updated' || paymentId) {
      if (!paymentId) {
        return res.status(200).send('No paymentId');
      }

      // Query Mercado Pago API directly to check actual payment status
      const paymentInfo = await getPaymentDetails(paymentId);
      
      if (paymentInfo) {
        const orderId = paymentInfo.external_reference;
        const mpStatus = paymentInfo.status;
        const amount = paymentInfo.transaction_amount;
        const paymentMethod = paymentInfo.payment_type_id || paymentInfo.payment_method_id;

        console.log(`[MERCADO PAGO VERIFY] Pagamento ${paymentId}: Status = ${mpStatus}, OrderId = ${orderId}`);

        if (mpStatus === 'approved' && orderId) {
          const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
          if (order) {
            processApprovedPayment({
              orderId: order.id,
              studentId: order.student_id,
              mpPaymentId: String(paymentId),
              paymentMethod,
              amount,
              rawData: JSON.stringify(paymentInfo),
            });
          }
        }
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('[MERCADO PAGO WEBHOOK ERROR]', error);
    // Always return 200 to MP so it doesn't repeatedly retry on non-critical processing issues
    return res.status(200).json({ error: 'Erro processado' });
  }
});

export default router;
