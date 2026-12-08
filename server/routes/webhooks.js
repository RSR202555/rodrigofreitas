import express from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import supabase from '../db/supabaseClient.js';
import { getPaymentDetails } from '../services/mercadoPagoService.js';

const router = express.Router();

/**
 * Verifies Mercado Pago's x-signature HMAC-SHA256 header when MERCADO_PAGO_WEBHOOK_SECRET is configured.
 */
function verifyMercadoPagoSignature(req, dataId) {
  const secret = (process.env.MERCADO_PAGO_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    console.warn('[MERCADO PAGO WEBHOOK] Aviso: MERCADO_PAGO_WEBHOOK_SECRET não configurado; validando apenas via consulta oficial à API.');
    return true;
  }

  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  if (!xSignature || !xRequestId || !dataId) {
    return false;
  }

  let ts = '';
  let v1 = '';
  for (const part of String(xSignature).split(',')) {
    const [key, value] = part.split('=', 2).map((s) => s.trim());
    if (key === 'ts') ts = value;
    if (key === 'v1') v1 = value;
  }

  if (!ts || !v1) {
    return false;
  }

  const manifest = `id:${String(dataId).toLowerCase()};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(v1, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function safeJsonParse(val) {
  if (!val) return null;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return { raw: String(val) };
  }
}

/**
 * Core function to process and register an approved payment
 * Idempotent: safe against duplicate deliveries
 */
export async function processApprovedPayment({ orderId, studentId, mpPaymentId, paymentMethod, amount, rawData }) {
  const now = new Date().toISOString();

  // 1. Idempotency check: see if payment was already recorded
  const { data: existingPayment } = await supabase
    .from('payments')
    .select('id, status')
    .eq('mp_payment_id', mpPaymentId)
    .maybeSingle();

  if (existingPayment) {
    console.log(`[PAYMENT IDEMPOTENCY] Pagamento ${mpPaymentId} já processado anteriormente.`);
    return { status: 'already_processed', paymentId: existingPayment.id };
  }

  // 2. Insert into payments table
  const paymentRecordId = uuidv4();
  const { error: paymentErr } = await supabase.from('payments').insert({
    id: paymentRecordId,
    order_id: orderId,
    student_id: studentId,
    mp_payment_id: mpPaymentId,
    payment_method: paymentMethod || 'pix',
    status: 'approved',
    amount,
    raw_data: safeJsonParse(rawData),
    created_at: now,
  });
  if (paymentErr) throw paymentErr;

  // 3. Update order status
  const { error: orderErr } = await supabase
    .from('orders')
    .update({ status: 'paid', mp_payment_id: mpPaymentId, updated_at: now })
    .eq('id', orderId);
  if (orderErr) throw orderErr;

  // 4. Update student status to AGUARDANDO_ANAMNESE
  const { data: student } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .maybeSingle();

  if (student) {
    await supabase
      .from('students')
      .update({ status: 'AGUARDANDO_ANAMNESE', updated_at: now })
      .eq('id', studentId);

    // 5. Ensure an anamnesis record exists for this student
    const { data: existingAnamnesis } = await supabase
      .from('anamneses')
      .select('id')
      .eq('student_id', studentId)
      .maybeSingle();

    if (!existingAnamnesis) {
      await supabase.from('anamneses').insert({
        id: uuidv4(),
        student_id: studentId,
        status: 'aguardando',
        current_step: 1,
        created_at: now,
        updated_at: now,
      });
    }

    // 6. Create internal notification for Gestor
    const { data: admin } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'gestor')
      .limit(1)
      .maybeSingle();

    await supabase.from('notifications').insert({
      id: uuidv4(),
      user_id: admin ? admin.id : null,
      title: 'Pagamento Aprovado! 🎉',
      message: `O aluno ${student.name} concluiu o pagamento da consultoria no valor de R$ ${Number(amount).toFixed(2)}. Status atualizado para: Aguardando Anamnese.`,
      type: 'payment_approved',
      read: false,
      metadata: { studentId, orderId, mpPaymentId, amount },
      created_at: now,
    });

    // 7. Audit log
    await supabase.from('audit_logs').insert({
      id: uuidv4(),
      user_id: student.user_id || null,
      action: 'PAYMENT_APPROVED',
      target_type: 'student',
      target_id: String(studentId),
      details: { mpPaymentId, amount, paymentMethod },
      created_at: now,
    });
  }

  return { status: 'success', paymentRecordId };
}

// Mercado Pago Webhook Handler
router.post('/mercadopago', async (req, res) => {
  try {
    const { action, type, data } = req.body || {};
    console.log('[MERCADO PAGO WEBHOOK] Notificação recebida:', { action, type, id: data ? data.id : null });

    const paymentId = (data && data.id) || req.query['data.id'] || req.query.id;
    const topic = type || req.body?.topic || req.query.topic;

    if (paymentId && !verifyMercadoPagoSignature(req, paymentId)) {
      console.warn('[MERCADO PAGO WEBHOOK] Assinatura x-signature inválida rejeitada.');
      return res.status(401).json({ error: 'Assinatura de webhook inválida' });
    }

    if (topic === 'payment' || action === 'payment.created' || action === 'payment.updated' || paymentId) {
      if (!paymentId) {
        return res.status(200).send('No paymentId');
      }

      const paymentInfo = await getPaymentDetails(String(paymentId));

      if (paymentInfo) {
        const orderId = paymentInfo.external_reference;
        const mpStatus = paymentInfo.status;
        const amount = paymentInfo.transaction_amount;
        const paymentMethod = paymentInfo.payment_type_id || paymentInfo.payment_method_id;

        console.log(`[MERCADO PAGO VERIFY] Pagamento ${paymentId}: Status = ${mpStatus}, OrderId = ${orderId}`);

        if (mpStatus === 'approved' && orderId) {
          const { data: order } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .maybeSingle();

          if (order && Number(amount) >= Number(order.amount)) {
            await processApprovedPayment({
              orderId: order.id,
              studentId: order.student_id,
              mpPaymentId: String(paymentId),
              paymentMethod,
              amount,
              rawData: paymentInfo,
            });
          } else if (order) {
            console.warn(`[MERCADO PAGO VERIFY] Valor pago (${amount}) menor que o valor do pedido (${order.amount}) para OrderId=${orderId}`);
          }
        }
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('[MERCADO PAGO WEBHOOK ERROR]', error);
    return res.status(200).json({ error: 'Erro processado' });
  }
});

export default router;
