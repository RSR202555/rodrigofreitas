import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import supabase, { formatStudentRow, getClientUrl, findStudentByUserOrEmail } from '../db/supabaseClient.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import { ensureSupabaseAuthUser } from '../services/supabaseAuthHelper.js';
import { ALLOWED_STUDENT_STATUSES, isValidEmail, isValidHttpUrl, isValidUuid } from '../utils/validation.js';

const router = express.Router();

// List all students with search and status filters
router.get('/', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { search, status } = req.query;
    let query = supabase
      .from('students')
      .select('*')
      .order('created_at', { ascending: false });

    if (status && status !== 'todos') {
      query = query.eq('status', status);
    }

    if (search && String(search).trim() !== '') {
      const term = String(search).trim();
      query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,cpf.ilike.%${term}%`);
    }

    const { data: studentsRaw, error } = await query;
    if (error) throw error;

    const list = studentsRaw || [];
    const ids = list.map((s) => s.id);

    const anamnesisCountMap = new Map();
    const protocolCountMap = new Map();
    const lastPaidMap = new Map();

    if (ids.length > 0) {
      const [{ data: anamRows }, { data: protoRows }, { data: orderRows }] = await Promise.all([
        supabase.from('anamneses').select('student_id').in('student_id', ids).eq('status', 'enviada'),
        supabase.from('protocols').select('student_id').in('student_id', ids).eq('status', 'published'),
        supabase
          .from('orders')
          .select('student_id, amount, created_at')
          .in('student_id', ids)
          .eq('status', 'paid')
          .order('created_at', { ascending: false }),
      ]);

      for (const r of anamRows || []) {
        anamnesisCountMap.set(r.student_id, (anamnesisCountMap.get(r.student_id) || 0) + 1);
      }
      for (const r of protoRows || []) {
        protocolCountMap.set(r.student_id, (protocolCountMap.get(r.student_id) || 0) + 1);
      }
      for (const r of orderRows || []) {
        if (!lastPaidMap.has(r.student_id)) {
          lastPaidMap.set(r.student_id, r.amount);
        }
      }
    }

    const students = list.map((s) => ({
      ...formatStudentRow(s),
      has_anamnesis: anamnesisCountMap.get(s.id) || 0,
      has_published_protocol: protocolCountMap.get(s.id) || 0,
      last_paid_amount: lastPaidMap.get(s.id) ?? null,
    }));

    return res.json({ students });
  } catch (error) {
    console.error('[GET STUDENTS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar alunos' });
  }
});

// Get logged-in student profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const student = await findStudentByUserOrEmail(req.user.id, req.user.email);

    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }
    return res.json({ student: formatStudentRow(student) });
  } catch (error) {
    console.error('[GET STUDENT ME ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar dados do aluno' });
  }
});

// Get single student detailed record
router.get('/:id', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { data: student, error: studentErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const [
      { data: orders },
      { data: payments },
      { data: anamnesis },
      { data: protocols },
      profileRes,
    ] = await Promise.all([
      supabase.from('orders').select('*').eq('student_id', id).order('created_at', { ascending: false }),
      supabase.from('payments').select('*').eq('student_id', id).order('created_at', { ascending: false }),
      supabase.from('anamneses').select('*').eq('student_id', id).maybeSingle(),
      supabase.from('protocols').select('*').eq('student_id', id).order('created_at', { ascending: false }),
      student.user_id
        ? supabase.from('profiles').select('id, name, email, role, phone, created_at').eq('id', student.user_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const profile = profileRes.data
      ? { ...profileRes.data, has_password: true }
      : null;

    return res.json({
      student: formatStudentRow(student),
      orders: orders || [],
      payments: payments || [],
      anamnesis: anamnesis || null,
      protocols: protocols || [],
      profile,
    });
  } catch (error) {
    console.error('[GET STUDENT DETAILS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar detalhes do aluno' });
  }
});

// Update student basic details
router.put('/:id', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'ID de aluno inválido' });
    }

    const { name, email, phone, cpf, mfittLink } = req.body;
    if (email !== undefined && !isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido' });
    }
    if (mfittLink !== undefined && mfittLink && String(mfittLink).trim() !== '' && !isValidHttpUrl(mfittLink)) {
      return res.status(400).json({ error: 'O link do MFITT deve começar com http:// ou https://' });
    }

    const now = new Date().toISOString();

    const updateFields = { updated_at: now };
    if (name !== undefined) updateFields.name = String(name).trim();
    if (email !== undefined) updateFields.email = String(email).toLowerCase().trim();
    if (phone !== undefined) updateFields.phone = phone;
    if (cpf !== undefined) updateFields.cpf = cpf;
    if (mfittLink !== undefined) updateFields.mfitt_link = mfittLink ? String(mfittLink).trim() : null;

    const { data: updated, error } = await supabase
      .from('students')
      .update(updateFields)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    return res.json({ success: true, student: formatStudentRow(updated) });
  } catch (error) {
    console.error('[UPDATE STUDENT ERROR]', error);
    return res.status(500).json({ error: 'Erro ao atualizar dados do aluno' });
  }
});

// Update student status manually
router.post('/:id/status', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!isValidUuid(id)) {
      return res.status(400).json({ error: 'ID de aluno inválido' });
    }
    if (!ALLOWED_STUDENT_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Status inválido' });
    }
    const now = new Date().toISOString();

    const { error } = await supabase
      .from('students')
      .update({ status, updated_at: now })
      .eq('id', id);

    if (error) throw error;

    await supabase.from('audit_logs').insert({
      id: uuidv4(),
      user_id: req.user.id,
      action: 'STATUS_CHANGED',
      target_type: 'student',
      target_id: String(id),
      details: { new_status: status },
      created_at: now,
    });

    return res.json({ success: true, message: `Status alterado para ${status}` });
  } catch (error) {
    console.error('[UPDATE STUDENT STATUS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao alterar status do aluno' });
  }
});

// Toggle student access (suspend / reactivate)
router.post('/:id/toggle-access', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const currentlyActive = student.access_active === true || student.access_active === 1;
    const newActiveState = !currentlyActive;
    const now = new Date().toISOString();

    const { error: updateErr } = await supabase
      .from('students')
      .update({ access_active: newActiveState, updated_at: now })
      .eq('id', id);

    if (updateErr) throw updateErr;

    return res.json({
      success: true,
      accessActive: newActiveState,
      message: newActiveState ? 'Acesso do aluno reativado com sucesso' : 'Acesso do aluno suspenso temporariamente',
    });
  } catch (error) {
    console.error('[TOGGLE STUDENT ACCESS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao alterar permissão de acesso do aluno' });
  }
});

// Manual Student & Access Creation by Gestor
router.post('/manual-create', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { name, email, phone, cpf, status = 'AGUARDANDO_ANAMNESE', password, mfittLink } = req.body;

    if (!name || !email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Nome e e-mail válido são obrigatórios' });
    }
    if (!ALLOWED_STUDENT_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Status inicial inválido' });
    }
    if (mfittLink && String(mfittLink).trim() !== '' && !isValidHttpUrl(mfittLink)) {
      return res.status(400).json({ error: 'O link do MFITT deve começar com http:// ou https://' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = (phone || '').trim();
    const cleanCpf = (cpf || '').trim();
    const now = new Date().toISOString();

    let { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('email', cleanEmail)
      .limit(1)
      .maybeSingle();

    const studentId = student ? student.id : uuidv4();
    const accessToken = student?.access_token || (uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, ''));
    let userId = student?.user_id || null;

    if (password && password.trim().length >= 6) {
      const profile = await ensureSupabaseAuthUser({
        email: cleanEmail,
        password: password.trim(),
        name: name.trim(),
        role: 'aluno',
        phone: cleanPhone || null,
        cpf: cleanCpf || null,
      });
      userId = profile.id;
    }

    if (student) {
      const { data: updated, error: updateErr } = await supabase
        .from('students')
        .update({
          name: name.trim(),
          phone: cleanPhone || student.phone || null,
          cpf: cleanCpf || student.cpf || null,
          status,
          mfitt_link: mfittLink !== undefined ? mfittLink || null : student.mfitt_link,
          user_id: userId || student.user_id,
          updated_at: now,
        })
        .eq('id', student.id)
        .select('*')
        .single();
      if (updateErr) throw updateErr;
      student = updated;
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from('students')
        .insert({
          id: studentId,
          user_id: userId,
          name: name.trim(),
          email: cleanEmail,
          phone: cleanPhone || null,
          cpf: cleanCpf || null,
          status,
          access_active: true,
          access_token: accessToken,
          mfitt_link: mfittLink || null,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single();
      if (insertErr) throw insertErr;
      student = inserted;
    }

    const { data: existingAnamnesis } = await supabase
      .from('anamneses')
      .select('id')
      .eq('student_id', student.id)
      .maybeSingle();

    if (!existingAnamnesis) {
      await supabase.from('anamneses').insert({
        id: uuidv4(),
        student_id: student.id,
        status: 'aguardando',
        current_step: 1,
        created_at: now,
        updated_at: now,
      });
    }

    return res.json({
      success: true,
      message: 'Aluno cadastrado e acesso configurado com sucesso!',
      student: formatStudentRow(student),
    });
  } catch (error) {
    console.error('[MANUAL CREATE STUDENT ERROR]', error);
    return res.status(500).json({ error: 'Erro ao cadastrar aluno manualmente' });
  }
});

// Set / Reset Student Password directly by Gestor
router.post('/:id/set-password', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.trim().length < 6) {
      return res.status(400).json({ error: 'A senha deve conter no mínimo 6 dígitos' });
    }

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const profile = await ensureSupabaseAuthUser({
      email: student.email,
      password: password.trim(),
      name: student.name,
      role: 'aluno',
      phone: student.phone,
      cpf: student.cpf,
    });

    const now = new Date().toISOString();
    const { data: updatedStudent, error: updateErr } = await supabase
      .from('students')
      .update({ user_id: profile.id, updated_at: now })
      .eq('id', student.id)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    return res.json({
      success: true,
      message: `Senha do aluno ${updatedStudent.name} definida com sucesso!`,
      student: formatStudentRow(updatedStudent),
    });
  } catch (error) {
    console.error('[SET STUDENT PASSWORD ERROR]', error);
    return res.status(500).json({ error: 'Erro ao definir senha do aluno' });
  }
});

// Generate / Get Secure Invite Link for Student
router.get('/:id/invite-link', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { id } = req.params;
    let { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    if (!student.access_token) {
      const newToken = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');
      const { data: updated, error: updateErr } = await supabase
        .from('students')
        .update({ access_token: newToken, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (updateErr) throw updateErr;
      student = updated;
    }

    const clientUrl = getClientUrl(req);
    const anamnesisLink = `${clientUrl}/anamnese/${student.access_token}`;
    const setupPasswordLink = `${clientUrl}/primeiro-acesso?token=${student.access_token}`;

    return res.json({
      accessToken: student.access_token,
      anamnesisLink,
      setupPasswordLink,
      studentName: student.name,
      studentEmail: student.email,
    });
  } catch (error) {
    console.error('[GET INVITE LINK ERROR]', error);
    return res.status(500).json({ error: 'Erro ao gerar link de convite' });
  }
});

export default router;
