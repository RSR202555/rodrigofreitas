import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import supabaseSync from '../services/supabaseSyncService.js';

const router = express.Router();

// Admin: Get all protocols grouped or filtered
router.get('/admin/all', authenticateToken, requireGestor, (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT p.*, s.name as student_name, s.email as student_email, s.phone as student_phone, 
             s.mfitt_link as student_mfitt_link, s.status as student_status, s.access_token
      FROM protocols p
      JOIN students s ON p.student_id = s.id
    `;
    const params = [];

    if (status && status !== 'todos') {
      query += ` WHERE p.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY p.updated_at DESC`;

    const protocols = db.prepare(query).all(...params);

    // Also get students that are waiting for a protocol (status = AGUARDANDO_ELABORACAO_PROTOCOLO or ANAMNESE_ENVIADA) without a published protocol
    const waitingStudents = db.prepare(`
      SELECT s.id, s.name, s.email, s.phone, s.status, s.created_at, s.access_token,
             a.submitted_at as anamnesis_date
      FROM students s
      LEFT JOIN anamneses a ON s.id = a.student_id
      WHERE s.status IN ('AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO')
      ORDER BY a.submitted_at DESC
    `).all();

    return res.json({
      protocols,
      waitingStudents,
    });
  } catch (error) {
    console.error('[ADMIN GET PROTOCOLS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar protocolos' });
  }
});

// Admin: Save Protocol (Draft or Publish)
router.post('/admin/save', authenticateToken, requireGestor, (req, res) => {
  try {
    const {
      id,
      studentId,
      name,
      description,
      orientations,
      recommendations,
      startDate,
      endDate,
      complementFiles,
      mfittLink,
      status = 'draft', // 'draft' | 'published'
    } = req.body;

    if (!studentId || !name) {
      return res.status(400).json({ error: 'Identificação do aluno e nome do protocolo são obrigatórios' });
    }

    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const now = new Date().toISOString();
    let protocolId = id;

    // Update MFITT link on student record
    if (mfittLink !== undefined) {
      db.prepare('UPDATE students SET mfitt_link = ?, updated_at = ? WHERE id = ?').run(
        mfittLink ? mfittLink.trim() : null,
        now,
        studentId
      );
    }

    if (protocolId) {
      // Update existing
      const existing = db.prepare('SELECT * FROM protocols WHERE id = ?').get(protocolId);
      if (!existing) {
        return res.status(404).json({ error: 'Protocolo não encontrado' });
      }

      const publishedAt = status === 'published' ? (existing.published_at || now) : null;

      db.prepare(`
        UPDATE protocols
        SET name = ?, description = ?, orientations = ?, recommendations = ?,
            start_date = ?, end_date = ?, complement_files = ?, status = ?,
            published_at = ?, updated_at = ?
        WHERE id = ?
      `).run(
        name.trim(),
        description || '',
        orientations || '',
        recommendations || '',
        startDate || null,
        endDate || null,
        complementFiles || null,
        status,
        publishedAt,
        now,
        protocolId
      );
    } else {
      // Create new protocol
      protocolId = uuidv4();
      const publishedAt = status === 'published' ? now : null;

      db.prepare(`
        INSERT INTO protocols (
          id, student_id, name, description, orientations, recommendations,
          start_date, end_date, complement_files, status, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        protocolId,
        studentId,
        name.trim(),
        description || '',
        orientations || '',
        recommendations || '',
        startDate || null,
        endDate || null,
        complementFiles || null,
        status,
        publishedAt,
        now,
        now
      );
    }

    // If publishing, update student status to PROTOCOLO_PUBLICADO / CONSULTORIA_ATIVA
    if (status === 'published') {
      db.prepare(`
        UPDATE students
        SET status = 'CONSULTORIA_ATIVA', updated_at = ?
        WHERE id = ?
      `).run(now, studentId);

      // Create notification for student (if user profile exists)
      if (student.user_id) {
        const notifId = uuidv4();
        db.prepare(`
          INSERT INTO notifications (id, user_id, title, message, type, read, metadata, created_at)
          VALUES (?, ?, ?, ?, 'protocol_ready', 0, ?, ?)
        `).run(
          notifId,
          student.user_id,
          'Seu Protocolo foi Publicado! 💪',
          `O personal Rodrigo Freitas publicou o seu protocolo personalizado "${name}". Acesse a plataforma e confira suas orientações e o treino no MFITT!`,
          JSON.stringify({ protocolId, studentId }),
          now
        );
      }

      // Log audit
      const auditId = uuidv4();
      db.prepare(`
        INSERT INTO audit_logs (id, user_id, action, target_type, target_id, details, created_at)
        VALUES (?, ?, 'PROTOCOL_PUBLISHED', 'student', ?, ?, ?)
      `).run(
        auditId,
        req.user.id,
        studentId,
        JSON.stringify({ protocolId, name, mfittLink }),
        now
      );
    } else {
      // If saving draft, set student status to PROTOCOLO_EM_ELABORACAO
      db.prepare(`
        UPDATE students
        SET status = 'PROTOCOLO_EM_ELABORACAO', updated_at = ?
        WHERE id = ? AND status = 'AGUARDANDO_ELABORACAO_PROTOCOLO'
      `).run(now, studentId);
    }

    const savedProtocol = db.prepare('SELECT * FROM protocols WHERE id = ?').get(protocolId);

    // Sync with Supabase cloud
    if (savedProtocol) {
      supabaseSync.upsertProtocol(savedProtocol);
    }
    supabaseSync.upsertStudent(db.prepare('SELECT * FROM students WHERE id = ?').get(studentId));

    return res.json({
      success: true,
      message: status === 'published' ? 'Protocolo publicado com sucesso!' : 'Rascunho do protocolo salvo com sucesso!',
      protocol: savedProtocol,
    });
  } catch (error) {
    console.error('[ADMIN SAVE PROTOCOL ERROR]', error);
    return res.status(500).json({ error: 'Erro ao salvar protocolo' });
  }
});

// Student: Get my published protocol and MFITT link
router.get('/my-protocol', authenticateToken, (req, res) => {
  try {
    let student = null;
    if (req.user.role === 'aluno') {
      student = db.prepare('SELECT * FROM students WHERE user_id = ? OR email = ?').get(req.user.id, req.user.email);
    } else {
      return res.status(400).json({ error: 'Endpoint exclusivo para alunos' });
    }

    if (!student) {
      return res.status(404).json({ error: 'Cadastro de aluno não localizado' });
    }

    // Get latest published protocol
    const protocol = db.prepare(`
      SELECT * FROM protocols 
      WHERE student_id = ? AND status = 'published'
      ORDER BY published_at DESC LIMIT 1
    `).get(student.id);

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        status: student.status,
        mfittLink: student.mfitt_link,
      },
      protocol,
    });
  } catch (error) {
    console.error('[GET MY PROTOCOL ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar protocolo do aluno' });
  }
});

// Admin: Get protocols for a specific student
router.get('/admin/student/:studentId', authenticateToken, requireGestor, (req, res) => {
  try {
    const { studentId } = req.params;
    const protocols = db.prepare('SELECT * FROM protocols WHERE student_id = ? ORDER BY created_at DESC').all(studentId);
    return res.json({ protocols });
  } catch (error) {
    console.error('[ADMIN GET STUDENT PROTOCOLS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar protocolos do aluno' });
  }
});

export default router;
