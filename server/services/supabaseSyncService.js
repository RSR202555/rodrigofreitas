import supabase from '../db/supabaseClient.js';

export const supabaseSync = {
  async upsertProfile(profile) {
    if (!supabase) return;
    try {
      await supabase.from('profiles').upsert({
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role || 'aluno',
        phone: profile.phone || null,
        cpf: profile.cpf || null,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SUPABASE SYNC PROFILE ERROR]', err.message);
    }
  },

  async upsertStudent(student) {
    if (!supabase) return;
    try {
      let validUserId = null;
      if (student.user_id) {
        const { data } = await supabase.from('profiles').select('id').eq('id', student.user_id).maybeSingle();
        if (data) validUserId = student.user_id;
      }

      await supabase.from('students').upsert({
        id: student.id,
        user_id: validUserId,
        name: student.name,
        email: student.email,
        phone: student.phone || null,
        cpf: student.cpf || null,
        status: student.status,
        access_active: student.access_active === 1,
        access_token: student.access_token,
        mfitt_link: student.mfitt_link || null,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SUPABASE SYNC STUDENT ERROR]', err.message);
    }
  },

  async upsertOrder(order) {
    if (!supabase) return;
    try {
      await supabase.from('orders').upsert({
        id: order.id,
        student_id: order.student_id,
        plan_id: order.plan_id,
        plan_name: order.plan_name,
        amount: order.amount,
        status: order.status,
        mp_preference_id: order.mp_preference_id || null,
        mp_payment_id: order.mp_payment_id || null,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SUPABASE SYNC ORDER ERROR]', err.message);
    }
  },

  async insertPayment(payment) {
    if (!supabase) return;
    try {
      await supabase.from('payments').upsert({
        id: payment.id,
        order_id: payment.order_id,
        student_id: payment.student_id,
        mp_payment_id: payment.mp_payment_id,
        payment_method: payment.payment_method,
        status: payment.status,
        amount: payment.amount,
        raw_data: payment.raw_data ? JSON.parse(payment.raw_data) : null,
      });
    } catch (err) {
      console.error('[SUPABASE SYNC PAYMENT ERROR]', err.message);
    }
  },

  async upsertAnamnesis(anamnesis) {
    if (!supabase) return;
    try {
      await supabase.from('anamneses').upsert({
        id: anamnesis.id,
        student_id: anamnesis.student_id,
        status: anamnesis.status,
        current_step: anamnesis.current_step,
        started_at: anamnesis.started_at || null,
        submitted_at: anamnesis.submitted_at || null,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SUPABASE SYNC ANAMNESIS ERROR]', err.message);
    }
  },

  async upsertAnamnesisAnswers(anamnesisId, answers) {
    if (!supabase || !answers) return;
    try {
      const records = Object.entries(answers).map(([key, val]) => ({
        anamnesis_id: anamnesisId,
        question_key: key,
        question_text: key,
        answer_value: typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''),
        updated_at: new Date().toISOString(),
      }));

      await supabase.from('anamnesis_answers').upsert(records, {
        onConflict: 'anamnesis_id,question_key',
      });
    } catch (err) {
      console.error('[SUPABASE SYNC ANSWERS ERROR]', err.message);
    }
  },

  async upsertProtocol(protocol) {
    if (!supabase) return;
    try {
      await supabase.from('protocols').upsert({
        id: protocol.id,
        student_id: protocol.student_id,
        name: protocol.name,
        description: protocol.description || null,
        orientations: protocol.orientations || null,
        recommendations: protocol.recommendations || null,
        start_date: protocol.start_date && String(protocol.start_date).trim() !== '' ? protocol.start_date : null,
        end_date: protocol.end_date && String(protocol.end_date).trim() !== '' ? protocol.end_date : null,
        complement_files: protocol.complement_files || null,
        status: protocol.status,
        published_at: protocol.published_at || null,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[SUPABASE SYNC PROTOCOL ERROR]', err.message);
    }
  },

  async insertNotification(notification) {
    if (!supabase) return;
    try {
      await supabase.from('notifications').insert({
        id: notification.id,
        user_id: notification.user_id || null,
        title: notification.title,
        message: notification.message,
        type: notification.type || 'info',
        read: notification.read === 1,
        metadata: notification.metadata ? JSON.parse(notification.metadata) : null,
      });
    } catch (err) {
      console.error('[SUPABASE SYNC NOTIFICATION ERROR]', err.message);
    }
  },
};

export default supabaseSync;
