import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import supabase from '../db/supabaseClient.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import { ALLOWED_ANAMNESIS_STATUSES, isValidUuid } from '../utils/validation.js';

const router = express.Router();

const OFFICIAL_QUESTIONS = [
  { question_key: 'nome_completo', question_number: 'CABECALHO', question_text: 'Nome Completo', description: 'Seu nome completo para cadastro e identificação', type: 'text', options: null, step: 1, order_index: 1, required: true },
  { question_key: 'email', question_number: 'CABECALHO', question_text: 'E-mail', description: 'E-mail utilizado na contratação', type: 'text', options: null, step: 1, order_index: 2, required: true },
  { question_key: 'data_nascimento', question_number: 'CABECALHO', question_text: 'Data de Nascimento', description: 'Informe sua data de nascimento', type: 'date', options: null, step: 1, order_index: 3, required: true },
  { question_key: 'sexo', question_number: 'CABECALHO', question_text: 'Sexo', description: 'Selecione seu sexo biológico', type: 'radio', options: ['Feminino', 'Masculino', 'Prefiro não informar'], step: 1, order_index: 4, required: true },
  { question_key: 'q1_objetivo', question_number: '1', question_text: '1. Qual o seu objetivo?', description: 'Ex: alívio de dor crônica, fortalecimento, ganho de mobilidade, postura, emagrecimento, qualidade de vida.', type: 'textarea', options: null, step: 1, order_index: 5, required: true },
  { question_key: 'q2_doenca', question_number: '2', question_text: '2. Possui alguma doença?', description: 'Hipertensão, diabetes, hérnia de disco, cardiopatia, fibromialgia, etc. (Caso não possua, digite "Não")', type: 'textarea', options: null, step: 2, order_index: 6, required: true },
  { question_key: 'q3_medicamento', question_number: '3', question_text: '3. Faz uso de medicamento?', description: 'Informe se toma algum remédio de uso contínuo ou frequente e quais são.', type: 'textarea', options: null, step: 2, order_index: 7, required: true },
  { question_key: 'q4_restricao_medica', question_number: '4', question_text: '4. Tem alguma restrição médica?', description: 'Alguma orientação médica proibindo certos exercícios, pesos ou movimentos.', type: 'textarea', options: null, step: 2, order_index: 8, required: true },
  { question_key: 'q5_cirurgia', question_number: '5', question_text: '5. Já fez alguma cirurgia? Qual?', description: 'Descreva quais cirurgias já realizou e há quanto tempo.', type: 'textarea', options: null, step: 2, order_index: 9, required: true },
  { question_key: 'q_sedentario', question_number: 'EXTRA', question_text: 'Está sedentário (a)? Se sim, há quanto tempo?', description: 'Ex: Não estou sedentário / Sim, há 6 meses / Sim, há mais de 2 anos.', type: 'textarea', options: null, step: 3, order_index: 10, required: true },
  { question_key: 'q6_pratica_atividade', question_number: '6', question_text: '6. Já praticou ou pratica algum tipo de atividade física? Qual?', description: 'Musculação, caminhada, pilates, natação, corrida, etc.', type: 'textarea', options: null, step: 3, order_index: 11, required: true },
  { question_key: 'q7_dias_semana', question_number: '7', question_text: '7. Em média, quantos dias por semana você pratica atividade física moderada a intensa (ex. caminhada rápida)?', description: 'Informe o número de dias por semana (ex: 0, 1, 2, 3, 4, 5, etc.)', type: 'number', options: null, step: 3, order_index: 12, required: true },
  { question_key: 'q8_minutos_atividade', question_number: '8', question_text: '8. Em média, quantos minutos de atividade física você pratica neste nível?', description: 'Informe a quantidade média em minutos (ex: 30, 45, 60 minutos)', type: 'number', options: null, step: 3, order_index: 13, required: true },
  { question_key: 'q8_dor_articulacao', question_number: '8', question_text: '8. Atualmente sente algum tipo de dor na articulação? Qual o nível da dor?', description: '0-3 leve (incomoda, mas não atrapalha) | 4-7 moderada (incomoda e limita alguns movimentos) | 8-10 severa (insuportável). Detalhe onde sente e a intensidade.', type: 'textarea', options: null, step: 4, order_index: 14, required: true },
  { question_key: 'q9_lesao', question_number: '9', question_text: '9. Já sofreu algum tipo de lesão? Ficou com restrição de movimento? Especifique.', description: 'Lesão em ombro, joelho, coluna, quadril, tornozelo, etc.', type: 'textarea', options: null, step: 4, order_index: 15, required: true },
  { question_key: 'q10_dor_muscular_tardia', question_number: '10', question_text: '10. Sente dor muscular tardia? Especifique.', description: 'Como seu corpo reage após esforços físicos? Sente dores intensas nos dias seguintes?', type: 'textarea', options: null, step: 4, order_index: 16, required: true },
  { question_key: 'q11_movimento_incomodo', question_number: '11', question_text: '11. Existe algum movimento que causa incômodo ou dor?', description: 'Ex: agachar, levantar os braços acima da cabeça, ficar muito tempo em pé, inclinar o tronco.', type: 'textarea', options: null, step: 4, order_index: 17, required: true },
  { question_key: 'q12_tempo_sentada', question_number: '12', question_text: '12. Maior parte do tempo sentada, com poucos movimentos.', description: 'Como é seu dia a dia em relação à postura e movimentação? Fica muitas horas na mesma posição?', type: 'textarea', options: null, step: 5, order_index: 18, required: true },
  { question_key: 'q13_estresse', question_number: '13', question_text: '13. Considera-se uma pessoa estressada? Se SIM, qual período do dia sente um nível maior de estresse?', description: 'Manhã, tarde, noite, ou contínuo?', type: 'textarea', options: null, step: 5, order_index: 19, required: true },
  { question_key: 'q14_sono', question_number: '14', question_text: '14. Quantas horas em média tem de sono? Horas que vai dormir e hora que acorda?', description: 'Ex: 7 horas por noite. Durmo às 23h e acordo às 06h.', type: 'textarea', options: null, step: 5, order_index: 20, required: true },
  { question_key: 'q15_profissao_rotina', question_number: '15', question_text: '15. Qual a sua profissão? Relate sua rotina de trabalho, por exemplo:', description: 'Descreva sua ocupação, carga horária e se exige ficar sentado, carregar peso ou esforço repetitivo.', type: 'textarea', options: null, step: 5, order_index: 21, required: true },
];

async function upsertAnswersToSupabase(anamnesisId, answers, now) {
  if (!answers || typeof answers !== 'object') return;
  const entries = Object.entries(answers);
  if (entries.length === 0) return;

  const { data: questions } = await supabase
    .from('anamnesis_questions')
    .select('question_key, question_text');

  const questionMap = new Map((questions || []).map((q) => [q.question_key, q.question_text]));

  const records = entries.map(([key, val]) => ({
    anamnesis_id: anamnesisId,
    question_key: key,
    question_text: questionMap.get(key) || key,
    answer_value: typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''),
    updated_at: now,
  }));

  const { error } = await supabase
    .from('anamnesis_answers')
    .upsert(records, { onConflict: 'anamnesis_id,question_key' });
  if (error) throw error;
}

// Get all anamnesis questions
router.get('/questions', async (req, res) => {
  try {
    let { data: questions, error } = await supabase
      .from('anamnesis_questions')
      .select('*')
      .order('step', { ascending: true })
      .order('order_index', { ascending: true });

    if (error) throw error;

    if (!questions || questions.length === 0) {
      const { data: seeded, error: seedErr } = await supabase
        .from('anamnesis_questions')
        .upsert(OFFICIAL_QUESTIONS, { onConflict: 'question_key' })
        .select('*')
        .order('step', { ascending: true })
        .order('order_index', { ascending: true });
      if (!seedErr && seeded) {
        questions = seeded;
      } else {
        questions = OFFICIAL_QUESTIONS;
      }
    }

    const formatted = questions.map((q) => ({
      ...q,
      options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
    }));

    return res.json({ questions: formatted });
  } catch (error) {
    console.error('[GET QUESTIONS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar perguntas da anamnese' });
  }
});

// Get Anamnesis and current answers by student token (public link sent after checkout)
router.get('/by-token/:token', async (req, res) => {
  try {
    const { token } = req.params;
    if (!token || token.length < 16) {
      return res.status(400).json({ error: 'Token de acesso inválido' });
    }

    const { data: student, error: studentErr } = await supabase
      .from('students')
      .select('*')
      .eq('access_token', token)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return res.status(404).json({ error: 'Token de acesso inválido ou expirado' });
    }

    if (student.access_active === false || student.access_active === 0) {
      return res.status(403).json({ error: 'Acesso suspenso para este aluno' });
    }

    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let { data: anamnesis } = await supabase
      .from('anamneses')
      .select('*')
      .eq('student_id', student.id)
      .maybeSingle();

    const now = new Date().toISOString();
    if (!anamnesis) {
      const { data: created, error: createErr } = await supabase
        .from('anamneses')
        .insert({
          id: uuidv4(),
          student_id: student.id,
          status: 'aguardando',
          current_step: 1,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();
      if (createErr) throw createErr;
      anamnesis = created;
    }

    const { data: answersList } = await supabase
      .from('anamnesis_answers')
      .select('*')
      .eq('anamnesis_id', anamnesis.id);

    const answersMap = {};
    for (const a of answersList || []) {
      answersMap[a.question_key] = a.answer_value;
    }

    if (!answersMap['nome_completo']) answersMap['nome_completo'] = student.name;
    if (!answersMap['email']) answersMap['email'] = student.email;

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        status: student.status,
      },
      anamnesis,
      answers: answersMap,
      isPaid: order ? order.status === 'paid' : true,
    });
  } catch (error) {
    console.error('[GET ANAMNESIS BY TOKEN ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar anamnese' });
  }
});

// Save Draft (Auto-save in real-time) - requires valid access_token
router.post('/save-draft', async (req, res) => {
  try {
    const { token, answers, currentStep } = req.body;

    if (!token || typeof token !== 'string' || token.length < 16) {
      return res.status(401).json({ error: 'Token de acesso obrigatório para salvar anamnese' });
    }

    const { data: student } = await supabase.from('students').select('*').eq('access_token', token).maybeSingle();

    if (!student) {
      return res.status(404).json({ error: 'Aluno não identificado' });
    }

    if (student.access_active === false || student.access_active === 0) {
      return res.status(403).json({ error: 'Acesso suspenso para este aluno' });
    }

    const parsedStep = Number(currentStep);
    const safeStep = Number.isInteger(parsedStep) && parsedStep >= 1 && parsedStep <= 5 ? parsedStep : 1;

    let { data: anamnesis } = await supabase
      .from('anamneses')
      .select('*')
      .eq('student_id', student.id)
      .maybeSingle();

    const now = new Date().toISOString();

    if (!anamnesis) {
      const { data: created, error: createErr } = await supabase
        .from('anamneses')
        .insert({
          id: uuidv4(),
          student_id: student.id,
          status: 'em_andamento',
          current_step: safeStep,
          started_at: now,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();
      if (createErr) throw createErr;
      anamnesis = created;
    } else {
      const newStatus = anamnesis.status === 'aguardando' ? 'em_andamento' : anamnesis.status;
      const startedAt = anamnesis.started_at || now;
      await supabase
        .from('anamneses')
        .update({
          status: newStatus,
          current_step: safeStep || anamnesis.current_step,
          started_at: startedAt,
          updated_at: now,
        })
        .eq('id', anamnesis.id);
    }

    if (student.status === 'AGUARDANDO_ANAMNESE') {
      await supabase
        .from('students')
        .update({ status: 'ANAMNESE_EM_ANDAMENTO', updated_at: now })
        .eq('id', student.id);
    }

    await upsertAnswersToSupabase(anamnesis.id, answers, now);

    return res.json({ success: true, message: 'Progresso salvo com sucesso', updatedAt: now });
  } catch (error) {
    console.error('[SAVE DRAFT ANAMNESIS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao salvar rascunho da anamnese' });
  }
});

// Submit Completed Anamnesis - requires valid access_token
router.post('/submit', async (req, res) => {
  try {
    const { token, answers } = req.body;

    if (!token || typeof token !== 'string' || token.length < 16) {
      return res.status(401).json({ error: 'Token de acesso obrigatório para enviar anamnese' });
    }

    const { data: student } = await supabase.from('students').select('*').eq('access_token', token).maybeSingle();

    if (!student) {
      return res.status(404).json({ error: 'Aluno não identificado' });
    }

    if (student.access_active === false || student.access_active === 0) {
      return res.status(403).json({ error: 'Acesso suspenso para este aluno' });
    }

    let { data: anamnesis } = await supabase
      .from('anamneses')
      .select('*')
      .eq('student_id', student.id)
      .maybeSingle();

    const now = new Date().toISOString();

    if (!anamnesis) {
      const { data: created, error: createErr } = await supabase
        .from('anamneses')
        .insert({
          id: uuidv4(),
          student_id: student.id,
          status: 'enviada',
          current_step: 5,
          started_at: now,
          submitted_at: now,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();
      if (createErr) throw createErr;
      anamnesis = created;
    } else {
      await supabase
        .from('anamneses')
        .update({ status: 'enviada', submitted_at: now, updated_at: now })
        .eq('id', anamnesis.id);
    }

    await upsertAnswersToSupabase(anamnesis.id, answers, now);

    await supabase
      .from('students')
      .update({ status: 'AGUARDANDO_ELABORACAO_PROTOCOLO', updated_at: now })
      .eq('id', student.id);

    const { data: admin } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'gestor')
      .limit(1)
      .maybeSingle();

    await supabase.from('notifications').insert({
      id: uuidv4(),
      user_id: admin ? admin.id : null,
      title: 'Nova Anamnese Enviada! 📋',
      message: `O aluno ${student.name} concluiu e enviou a sua anamnese. Pronto para análise e elaboração do protocolo.`,
      type: 'anamnese_submitted',
      read: false,
      metadata: { studentId: student.id, anamnesisId: anamnesis.id },
      created_at: now,
    });

    await supabase.from('audit_logs').insert({
      id: uuidv4(),
      user_id: student.user_id || null,
      action: 'ANAMNESIS_SUBMITTED',
      target_type: 'student',
      target_id: String(student.id),
      details: { submitted_at: now },
      created_at: now,
    });

    return res.json({
      success: true,
      message: 'Anamnese enviada com sucesso! O personal Rodrigo Freitas foi notificado e iniciará a elaboração do seu protocolo.',
      submittedAt: now,
      studentId: student.id,
    });
  } catch (error) {
    console.error('[SUBMIT ANAMNESIS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao enviar anamnese' });
  }
});

// Admin: Get All Anamneses with filters
router.get('/admin/all', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase
      .from('anamneses')
      .select('*, students(name, email, phone, status)')
      .order('updated_at', { ascending: false });

    if (status && status !== 'todos') {
      query = query.eq('status', status);
    }

    const { data: anamneses, error } = await query;
    if (error) throw error;

    const list = anamneses || [];
    const ids = list.map((a) => a.id);
    const countsMap = new Map();

    if (ids.length > 0) {
      const { data: answerRows } = await supabase
        .from('anamnesis_answers')
        .select('anamnesis_id, answer_value')
        .in('anamnesis_id', ids);

      for (const row of answerRows || []) {
        if (row.answer_value !== null && row.answer_value !== '') {
          countsMap.set(row.anamnesis_id, (countsMap.get(row.anamnesis_id) || 0) + 1);
        }
      }
    }

    const formatted = list.map((item) => {
      const { students: st, ...rest } = item;
      return {
        ...rest,
        student_name: st?.name || '',
        student_email: st?.email || '',
        student_phone: st?.phone || '',
        student_status: st?.status || '',
        answeredCount: countsMap.get(item.id) || 0,
      };
    });

    return res.json({ anamneses: formatted });
  } catch (error) {
    console.error('[ADMIN GET ANAMNESES ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar anamneses' });
  }
});

// Admin: Get single student's complete anamnesis with answers
router.get('/admin/student/:studentId', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { data: student, error: studentErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const { data: anamnesis, error: anamErr } = await supabase
      .from('anamneses')
      .select('*')
      .eq('student_id', studentId)
      .maybeSingle();

    if (anamErr) throw anamErr;
    if (!anamnesis) {
      return res.status(404).json({ error: 'Anamnese não encontrada para este aluno' });
    }

    const [{ data: questions }, { data: answersRows }] = await Promise.all([
      supabase
        .from('anamnesis_questions')
        .select('*')
        .order('step', { ascending: true })
        .order('order_index', { ascending: true }),
      supabase
        .from('anamnesis_answers')
        .select('question_key, answer_value, updated_at')
        .eq('anamnesis_id', anamnesis.id),
    ]);

    const answerByKey = new Map((answersRows || []).map((a) => [a.question_key, a]));
    const answers = (questions || []).map((q) => {
      const ans = answerByKey.get(q.question_key);
      return {
        step: q.step,
        order_index: q.order_index,
        question_number: q.question_number,
        question_text: q.question_text,
        description: q.description,
        type: q.type,
        question_key: q.question_key,
        answer_value: ans ? ans.answer_value : null,
        updated_at: ans ? ans.updated_at : null,
      };
    });

    return res.json({
      student,
      anamnesis,
      answers,
    });
  } catch (error) {
    console.error('[ADMIN GET STUDENT ANAMNESIS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar detalhes da anamnese' });
  }
});

// Admin: Update Anamnesis status
router.put('/admin/status/:anamnesisId', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { anamnesisId } = req.params;
    const { status } = req.body;

    if (!isValidUuid(anamnesisId)) {
      return res.status(400).json({ error: 'ID de anamnese inválido' });
    }
    if (!ALLOWED_ANAMNESIS_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Status de anamnese inválido' });
    }

    const now = new Date().toISOString();

    const { error } = await supabase
      .from('anamneses')
      .update({ status, updated_at: now })
      .eq('id', anamnesisId);

    if (error) throw error;

    return res.json({ success: true, message: 'Status da anamnese atualizado' });
  } catch (error) {
    console.error('[ADMIN UPDATE ANAMNESIS STATUS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao atualizar status da anamnese' });
  }
});

export default router;
