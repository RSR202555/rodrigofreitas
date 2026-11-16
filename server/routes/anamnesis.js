import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import supabaseSync from '../services/supabaseSyncService.js';

const router = express.Router();

// Get all anamnesis questions
router.get('/questions', (req, res) => {
  try {
    const questions = db.prepare(`
      SELECT * FROM anamnesis_questions 
      ORDER BY step ASC, order_index ASC
    `).all();

    const formatted = questions.map(q => ({
      ...q,
      options: q.options ? JSON.parse(q.options) : null,
    }));

    return res.json({ questions: formatted });
  } catch (error) {
    console.error('[GET QUESTIONS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar perguntas da anamnese' });
  }
});

// Get Anamnesis and current answers by student token (public link sent after checkout)
router.get('/by-token/:token', (req, res) => {
  try {
    const { token } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE access_token = ?').get(token);

    if (!student) {
      return res.status(404).json({ error: 'Token de acesso inválido ou expirado' });
    }

    // Check payment status - payment must be approved or anamnese ready
    const order = db.prepare('SELECT * FROM orders WHERE student_id = ? ORDER BY created_at DESC LIMIT 1').get(student.id);

    // Get or create anamnesis
    let anamnesis = db.prepare('SELECT * FROM anamneses WHERE student_id = ?').get(student.id);
    const now = new Date().toISOString();

    if (!anamnesis) {
      const anamnesisId = uuidv4();
      db.prepare(`
        INSERT INTO anamneses (id, student_id, status, current_step, created_at, updated_at)
        VALUES (?, ?, 'aguardando', 1, ?, ?)
      `).run(anamnesisId, student.id, now, now);
      anamnesis = db.prepare('SELECT * FROM anamneses WHERE id = ?').get(anamnesisId);
    }

    const answersList = db.prepare('SELECT * FROM anamnesis_answers WHERE anamnesis_id = ?').all(anamnesis.id);
    const answersMap = {};
    for (const a of answersList) {
      answersMap[a.question_key] = a.answer_value;
    }

    // Pre-populate header if not answered yet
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

// Save Draft (Auto-save in real-time)
router.post('/save-draft', (req, res) => {
  try {
    const { token, studentId, answers, currentStep } = req.body;

    let student = null;
    if (token) {
      student = db.prepare('SELECT * FROM students WHERE access_token = ?').get(token);
    } else if (studentId) {
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    }

    if (!student) {
      return res.status(404).json({ error: 'Aluno não identificado' });
    }

    let anamnesis = db.prepare('SELECT * FROM anamneses WHERE student_id = ?').get(student.id);
    const now = new Date().toISOString();

    if (!anamnesis) {
      const anamnesisId = uuidv4();
      db.prepare(`
        INSERT INTO anamneses (id, student_id, status, current_step, started_at, created_at, updated_at)
        VALUES (?, ?, 'em_andamento', ?, ?, ?, ?)
      `).run(anamnesisId, student.id, currentStep || 1, now, now, now);
      anamnesis = db.prepare('SELECT * FROM anamneses WHERE id = ?').get(anamnesisId);
    } else {
      const newStatus = anamnesis.status === 'aguardando' ? 'em_andamento' : anamnesis.status;
      const startedAt = anamnesis.started_at || now;
      db.prepare(`
        UPDATE anamneses
        SET status = ?, current_step = ?, started_at = ?, updated_at = ?
        WHERE id = ?
      `).run(newStatus, currentStep || anamnesis.current_step, startedAt, now, anamnesis.id);
    }

    // Update student status to ANAMNESE_EM_ANDAMENTO if it was AGUARDANDO_ANAMNESE
    if (student.status === 'AGUARDANDO_ANAMNESE') {
      db.prepare(`UPDATE students SET status = 'ANAMNESE_EM_ANDAMENTO', updated_at = ? WHERE id = ?`).run(now, student.id);
    }

    // Upsert answers
    if (answers && typeof answers === 'object') {
      const upsertStmt = db.prepare(`
        INSERT INTO anamnesis_answers (id, anamnesis_id, question_key, question_text, answer_value, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(anamnesis_id, question_key) DO UPDATE SET
          answer_value = excluded.answer_value,
          updated_at = excluded.updated_at
      `);

      const questions = db.prepare('SELECT question_key, question_text FROM anamnesis_questions').all();
      const questionMap = new Map(questions.map(q => [q.question_key, q.question_text]));

      const upsertTx = db.transaction((ans) => {
        for (const [key, val] of Object.entries(ans)) {
          const qText = questionMap.get(key) || key;
          const valString = typeof val === 'object' ? JSON.stringify(val) : String(val ?? '');
          upsertStmt.run(uuidv4(), anamnesis.id, key, qText, valString, now, now);
        }
      });

      upsertTx(answers);
    }

    // Sync with Supabase cloud
    supabaseSync.upsertAnamnesis(anamnesis);
    supabaseSync.upsertAnamnesisAnswers(anamnesis.id, answers);

    return res.json({ success: true, message: 'Progresso salvo com sucesso', updatedAt: now });
  } catch (error) {
    console.error('[SAVE DRAFT ANAMNESIS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao salvar rascunho da anamnese' });
  }
});

// Submit Completed Anamnesis
router.post('/submit', (req, res) => {
  try {
    const { token, studentId, answers } = req.body;

    let student = null;
    if (token) {
      student = db.prepare('SELECT * FROM students WHERE access_token = ?').get(token);
    } else if (studentId) {
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    }

    if (!student) {
      return res.status(404).json({ error: 'Aluno não identificado' });
    }

    let anamnesis = db.prepare('SELECT * FROM anamneses WHERE student_id = ?').get(student.id);
    const now = new Date().toISOString();

    if (!anamnesis) {
      const anamnesisId = uuidv4();
      db.prepare(`
        INSERT INTO anamneses (id, student_id, status, current_step, started_at, submitted_at, created_at, updated_at)
        VALUES (?, ?, 'enviada', 5, ?, ?, ?, ?)
      `).run(anamnesisId, student.id, now, now, now, now);
      anamnesis = db.prepare('SELECT * FROM anamneses WHERE id = ?').get(anamnesisId);
    } else {
      db.prepare(`
        UPDATE anamneses
        SET status = 'enviada', submitted_at = ?, updated_at = ?
        WHERE id = ?
      `).run(now, now, anamnesis.id);
    }

    // Save final answers
    if (answers && typeof answers === 'object') {
      const upsertStmt = db.prepare(`
        INSERT INTO anamnesis_answers (id, anamnesis_id, question_key, question_text, answer_value, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(anamnesis_id, question_key) DO UPDATE SET
          answer_value = excluded.answer_value,
          updated_at = excluded.updated_at
      `);

      const questions = db.prepare('SELECT question_key, question_text FROM anamnesis_questions').all();
      const questionMap = new Map(questions.map(q => [q.question_key, q.question_text]));

      const upsertTx = db.transaction((ans) => {
        for (const [key, val] of Object.entries(ans)) {
          const qText = questionMap.get(key) || key;
          const valString = typeof val === 'object' ? JSON.stringify(val) : String(val ?? '');
          upsertStmt.run(uuidv4(), anamnesis.id, key, qText, valString, now, now);
        }
      });

      upsertTx(answers);
    }

    // Update student status to AGUARDANDO_ELABORACAO_PROTOCOLO
    db.prepare(`
      UPDATE students 
      SET status = 'AGUARDANDO_ELABORACAO_PROTOCOLO', updated_at = ? 
      WHERE id = ?
    `).run(now, student.id);

    // Notify personal trainer / Gestor
    const admin = db.prepare("SELECT id FROM profiles WHERE role = 'gestor' LIMIT 1").get();
    const notifId = uuidv4();
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, read, metadata, created_at)
      VALUES (?, ?, ?, ?, 'anamnese_submitted', 0, ?, ?)
    `).run(
      notifId,
      admin ? admin.id : null,
      'Nova Anamnese Enviada! 📋',
      `O aluno ${student.name} concluiu e enviou a sua anamnese. Pronto para análise e elaboração do protocolo.`,
      JSON.stringify({ studentId: student.id, anamnesisId: anamnesis.id }),
      now
    );

    // Log action
    const auditId = uuidv4();
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'ANAMNESIS_SUBMITTED', 'student', ?, ?, ?)
    `).run(
      auditId,
      student.user_id || 'student',
      student.id,
      JSON.stringify({ submitted_at: now }),
      now
    );

    // Sync with Supabase cloud
    supabaseSync.upsertAnamnesis(db.prepare('SELECT * FROM anamneses WHERE id = ?').get(anamnesis.id));
    supabaseSync.upsertStudent(db.prepare('SELECT * FROM students WHERE id = ?').get(student.id));
    if (answers) {
      supabaseSync.upsertAnamnesisAnswers(anamnesis.id, answers);
    }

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
router.get('/admin/all', authenticateToken, requireGestor, (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT a.*, s.name as student_name, s.email as student_email, s.phone as student_phone, s.status as student_status
      FROM anamneses a
      JOIN students s ON a.student_id = s.id
    `;
    const params = [];

    if (status && status !== 'todos') {
      query += ` WHERE a.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY a.updated_at DESC`;

    const anamneses = db.prepare(query).all(...params);

    // Count answers per anamnesis
    const formatted = anamneses.map(item => {
      const totalAnswers = db.prepare('SELECT COUNT(*) as count FROM anamnesis_answers WHERE anamnesis_id = ? AND answer_value IS NOT NULL AND answer_value != ""').get(item.id).count;
      return {
        ...item,
        answeredCount: totalAnswers,
      };
    });

    return res.json({ anamneses: formatted });
  } catch (error) {
    console.error('[ADMIN GET ANAMNESES ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar anamneses' });
  }
});

// Admin: Get single student's complete anamnesis with answers
router.get('/admin/student/:studentId', authenticateToken, requireGestor, (req, res) => {
  try {
    const { studentId } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const anamnesis = db.prepare('SELECT * FROM anamneses WHERE student_id = ?').get(studentId);
    if (!anamnesis) {
      return res.status(404).json({ error: 'Anamnese não encontrada para este aluno' });
    }

    const answers = db.prepare(`
      SELECT q.step, q.order_index, q.question_number, q.question_text, q.description, q.type, a.question_key, a.answer_value, a.updated_at
      FROM anamnesis_questions q
      LEFT JOIN anamnesis_answers a ON q.question_key = a.question_key AND a.anamnesis_id = ?
      ORDER BY q.step ASC, q.order_index ASC
    `).all(anamnesis.id);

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

// Admin: Update Anamnesis status (e.g. em_analise)
router.put('/admin/status/:anamnesisId', authenticateToken, requireGestor, (req, res) => {
  try {
    const { anamnesisId } = req.params;
    const { status } = req.body;
    const now = new Date().toISOString();

    db.prepare('UPDATE anamneses SET status = ?, updated_at = ? WHERE id = ?').run(status, now, anamnesisId);

    return res.json({ success: true, message: 'Status da anamnese atualizado' });
  } catch (error) {
    console.error('[ADMIN UPDATE ANAMNESIS STATUS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao atualizar status da anamnese' });
  }
});

export default router;
