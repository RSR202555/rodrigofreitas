import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import supabase, { findStudentByUserOrEmail } from '../db/supabaseClient.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import { ALLOWED_PROTOCOL_STATUSES, isValidHttpUrl, isValidUuid } from '../utils/validation.js';

const router = express.Router();

// Admin: Get all protocols grouped or filtered
router.get('/admin/all', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase
      .from('protocols')
      .select('*, students(name, email, phone, mfitt_link, status, access_token)')
      .order('updated_at', { ascending: false });

    if (status && status !== 'todos') {
      query = query.eq('status', status);
    }

    const [{ data: protocolsRaw, error: pErr }, { data: waitingRaw, error: wErr }] = await Promise.all([
      query,
      supabase
        .from('students')
        .select('id, name, email, phone, status, created_at, access_token, anamneses(submitted_at)')
        .in('status', ['AGUARDANDO_ELABORACAO_PROTOCOLO', 'ANAMNESE_ENVIADA', 'PROTOCOLO_EM_ELABORACAO']),
    ]);

    if (pErr) throw pErr;
    if (wErr) throw wErr;

    const protocols = (protocolsRaw || []).map((p) => {
      const { students: st, ...rest } = p;
      return {
        ...rest,
        student_name: st?.name || '',
        student_email: st?.email || '',
        student_phone: st?.phone || '',
        student_mfitt_link: st?.mfitt_link || null,
        student_status: st?.status || '',
        access_token: st?.access_token || '',
      };
    });

    const waitingStudents = (waitingRaw || [])
      .map((s) => {
        const anamList = Array.isArray(s.anamneses) ? s.anamneses : s.anamneses ? [s.anamneses] : [];
        return {
          id: s.id,
          name: s.name,
          email: s.email,
          phone: s.phone,
          status: s.status,
          created_at: s.created_at,
          access_token: s.access_token,
          anamnesis_date: anamList[0]?.submitted_at || null,
        };
      })
      .sort((a, b) => new Date(b.anamnesis_date || 0) - new Date(a.anamnesis_date || 0));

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
router.post('/admin/save', authenticateToken, requireGestor, async (req, res) => {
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
      status = 'draft',
    } = req.body;

    if (!studentId || !isValidUuid(studentId) || !name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({ error: 'Identificação do aluno e nome do protocolo são obrigatórios' });
    }
    if (!ALLOWED_PROTOCOL_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Status do protocolo inválido' });
    }
    if (mfittLink && String(mfittLink).trim() !== '' && !isValidHttpUrl(mfittLink)) {
      return res.status(400).json({ error: 'O link do MFITT deve começar com http:// ou https://' });
    }

    const { data: student, error: studentErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const now = new Date().toISOString();
    let protocolId = id;

    if (mfittLink !== undefined) {
      await supabase
        .from('students')
        .update({ mfitt_link: mfittLink ? mfittLink.trim() : null, updated_at: now })
        .eq('id', studentId);
    }

    const normalizedStart = startDate && String(startDate).trim() !== '' ? startDate : null;
    const normalizedEnd = endDate && String(endDate).trim() !== '' ? endDate : null;
    let savedProtocol = null;

    if (protocolId) {
      const { data: existing } = await supabase
        .from('protocols')
        .select('*')
        .eq('id', protocolId)
        .maybeSingle();

      if (!existing) {
        return res.status(404).json({ error: 'Protocolo não encontrado' });
      }

      const publishedAt = status === 'published' ? (existing.published_at || now) : null;

      const { data: updated, error: updateErr } = await supabase
        .from('protocols')
        .update({
          name: name.trim(),
          description: description || '',
          orientations: orientations || '',
          recommendations: recommendations || '',
          start_date: normalizedStart,
          end_date: normalizedEnd,
          complement_files: complementFiles || null,
          status,
          published_at: publishedAt,
          updated_at: now,
        })
        .eq('id', protocolId)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      savedProtocol = updated;
    } else {
      protocolId = uuidv4();
      const publishedAt = status === 'published' ? now : null;

      const { data: inserted, error: insertErr } = await supabase
        .from('protocols')
        .insert({
          id: protocolId,
          student_id: studentId,
          name: name.trim(),
          description: description || '',
          orientations: orientations || '',
          recommendations: recommendations || '',
          start_date: normalizedStart,
          end_date: normalizedEnd,
          complement_files: complementFiles || null,
          status,
          published_at: publishedAt,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();

      if (insertErr) throw insertErr;
      savedProtocol = inserted;
    }

    if (status === 'published') {
      await supabase
        .from('students')
        .update({ status: 'CONSULTORIA_ATIVA', updated_at: now })
        .eq('id', studentId);

      if (student.user_id) {
        await supabase.from('notifications').insert({
          id: uuidv4(),
          user_id: student.user_id,
          title: 'Seu Protocolo foi Publicado! 💪',
          message: `O personal Rodrigo Freitas publicou o seu protocolo personalizado "${name}". Acesse a plataforma e confira suas orientações e o treino no MFITT!`,
          type: 'protocol_ready',
          read: false,
          metadata: { protocolId, studentId },
          created_at: now,
        });
      }

      await supabase.from('audit_logs').insert({
        id: uuidv4(),
        user_id: req.user.id,
        action: 'PROTOCOL_PUBLISHED',
        target_type: 'student',
        target_id: String(studentId),
        details: { protocolId, name, mfittLink },
        created_at: now,
      });
    } else {
      await supabase
        .from('students')
        .update({ status: 'PROTOCOLO_EM_ELABORACAO', updated_at: now })
        .eq('id', studentId)
        .eq('status', 'AGUARDANDO_ELABORACAO_PROTOCOLO');
    }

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
router.get('/my-protocol', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'aluno') {
      return res.status(400).json({ error: 'Endpoint exclusivo para alunos' });
    }

    const student = await findStudentByUserOrEmail(req.user.id, req.user.email);

    if (!student) {
      return res.status(404).json({ error: 'Cadastro de aluno não localizado' });
    }

    const { data: protocol } = await supabase
      .from('protocols')
      .select('*')
      .eq('student_id', student.id)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        status: student.status,
        mfittLink: student.mfitt_link,
      },
      protocol: protocol || null,
    });
  } catch (error) {
    console.error('[GET MY PROTOCOL ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar protocolo do aluno' });
  }
});

// Admin: Get protocols for a specific student
router.get('/admin/student/:studentId', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { data: protocols, error } = await supabase
      .from('protocols')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.json({ protocols: protocols || [] });
  } catch (error) {
    console.error('[ADMIN GET STUDENT PROTOCOLS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar protocolos do aluno' });
  }
});

export default router;
