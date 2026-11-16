import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import { authenticateToken, requireGestor } from '../middleware/authMiddleware.js';
import supabaseSync from '../services/supabaseSyncService.js';
import supabase from '../db/supabaseClient.js';

const router = express.Router();

// List all students with search and status filters
router.get('/', authenticateToken, requireGestor, (req, res) => {
  try {
    const { search, status } = req.query;
    let query = `
      SELECT s.*, 
             (SELECT COUNT(*) FROM anamneses a WHERE a.student_id = s.id AND a.status = 'enviada') as has_anamnesis,
             (SELECT COUNT(*) FROM protocols p WHERE p.student_id = s.id AND p.status = 'published') as has_published_protocol,
             (SELECT p.amount FROM orders p WHERE p.student_id = s.id AND p.status = 'paid' ORDER BY p.created_at DESC LIMIT 1) as last_paid_amount
      FROM students s
      WHERE 1=1
    `;
    const params = [];

    if (search && search.trim() !== '') {
      query += ` AND (s.name LIKE ? OR s.email LIKE ? OR s.phone LIKE ? OR s.cpf LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    if (status && status !== 'todos') {
      query += ` AND s.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY s.created_at DESC`;

    const students = db.prepare(query).all(...params);
    return res.json({ students });
  } catch (error) {
    console.error('[GET STUDENTS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao listar alunos' });
  }
});

// Get logged-in student profile
router.get('/me', authenticateToken, (req, res) => {
  try {
    const student = db.prepare('SELECT * FROM students WHERE user_id = ? OR email = ?').get(req.user.id, req.user.email);
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }
    return res.json({ student });
  } catch (error) {
    console.error('[GET STUDENT ME ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar dados do aluno' });
  }
});

// Get single student detailed record
router.get('/:id', authenticateToken, requireGestor, (req, res) => {
  try {
    const { id } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);

    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const orders = db.prepare('SELECT * FROM orders WHERE student_id = ? ORDER BY created_at DESC').all(id);
    const payments = db.prepare('SELECT * FROM payments WHERE student_id = ? ORDER BY created_at DESC').all(id);
    const anamnesis = db.prepare('SELECT * FROM anamneses WHERE student_id = ?').get(id);
    const protocols = db.prepare('SELECT * FROM protocols WHERE student_id = ? ORDER BY created_at DESC').all(id);
    const profile = student.user_id ? db.prepare('SELECT id, name, email, role, phone, created_at, (password_hash IS NOT NULL) as has_password FROM profiles WHERE id = ?').get(student.user_id) : null;

    return res.json({
      student,
      orders,
      payments,
      anamnesis,
      protocols,
      profile,
    });
  } catch (error) {
    console.error('[GET STUDENT DETAILS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao buscar detalhes do aluno' });
  }
});

// Update student basic details
router.put('/:id', authenticateToken, requireGestor, (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, cpf, mfittLink } = req.body;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE students
      SET name = COALESCE(?, name),
          email = COALESCE(?, email),
          phone = COALESCE(?, phone),
          cpf = COALESCE(?, cpf),
          mfitt_link = COALESCE(?, mfitt_link),
          updated_at = ?
      WHERE id = ?
    `).run(name, email, phone, cpf, mfittLink, now, id);

    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (updated) {
      supabaseSync.upsertStudent(updated);
    }
    return res.json({ success: true, student: updated });
  } catch (error) {
    console.error('[UPDATE STUDENT ERROR]', error);
    return res.status(500).json({ error: 'Erro ao atualizar dados do aluno' });
  }
});

// Update student status manually
router.post('/:id/status', authenticateToken, requireGestor, (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const now = new Date().toISOString();

    db.prepare('UPDATE students SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'STATUS_CHANGED', 'student', ?, ?, ?)
    `).run(uuidv4(), req.user.id, id, JSON.stringify({ new_status: status }), now);

    const updatedStudent = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (updatedStudent) {
      supabaseSync.upsertStudent(updatedStudent);
    }

    return res.json({ success: true, message: `Status alterado para ${status}` });
  } catch (error) {
    console.error('[UPDATE STUDENT STATUS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao alterar status do aluno' });
  }
});

// Toggle student access (suspend / reactivate)
router.post('/:id/toggle-access', authenticateToken, requireGestor, (req, res) => {
  try {
    const { id } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);

    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const newActiveState = student.access_active === 1 ? 0 : 1;
    const now = new Date().toISOString();

    db.prepare('UPDATE students SET access_active = ?, updated_at = ? WHERE id = ?').run(newActiveState, now, id);

    return res.json({
      success: true,
      accessActive: newActiveState === 1,
      message: newActiveState === 1 ? 'Acesso do aluno reativado com sucesso' : 'Acesso do aluno suspenso temporariamente',
    });
  } catch (error) {
    console.error('[TOGGLE STUDENT ACCESS ERROR]', error);
    return res.status(500).json({ error: 'Erro ao alterar permissão de acesso do aluno' });
  }
});

// Manual Student & Access Creation by Gestor
router.post('/manual-create', authenticateToken, requireGestor, async (req, res) => {
  try {
    const { name, email, phone, cpf, planId = 'mensal', status = 'AGUARDANDO_ANAMNESE', password, mfittLink } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Nome e e-mail são obrigatórios' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = (phone || '').trim();
    const cleanCpf = (cpf || '').trim();
    const now = new Date().toISOString();

    let student = db.prepare('SELECT * FROM students WHERE email = ?').get(cleanEmail);
    const studentId = student ? student.id : uuidv4();
    const accessToken = student?.access_token || (uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, ''));

    let userId = student?.user_id || null;

    // If password provided, create / update auth profile
    if (password && password.trim().length >= 6) {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(password, salt);

      // Check in Supabase Auth
      let supabaseUserId = null;
      if (supabase) {
        try {
          const { data: userList } = await supabase.auth.admin.listUsers();
          const existingSbUser = userList?.users?.find(u => u.email === cleanEmail);

          if (existingSbUser) {
            await supabase.auth.admin.updateUserById(existingSbUser.id, { password, user_metadata: { name, role: 'aluno' } });
            supabaseUserId = existingSbUser.id;
          } else {
            const { data: newUser } = await supabase.auth.admin.createUser({
              email: cleanEmail,
              password,
              email_confirm: true,
              user_metadata: { name, role: 'aluno', phone: cleanPhone }
            });
            supabaseUserId = newUser?.user?.id;
          }
        } catch (sbErr) {
          console.error('[SUPABASE AUTH MANUAL CREATE]', sbErr.message);
        }
      }

      userId = supabaseUserId || userId || uuidv4();

      const existingProfile = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
      if (existingProfile) {
        db.prepare("UPDATE profiles SET name = ?, password_hash = ?, phone = ?, cpf = ?, updated_at = ? WHERE id = ?")
          .run(name.trim(), hash, cleanPhone || null, cleanCpf || null, now, existingProfile.id);
        userId = existingProfile.id;
      } else {
        db.prepare("INSERT INTO profiles (id, name, email, password_hash, role, phone, cpf, created_at, updated_at) VALUES (?, ?, ?, ?, 'aluno', ?, ?, ?, ?)")
          .run(userId, name.trim(), cleanEmail, hash, cleanPhone || null, cleanCpf || null, now, now);
      }
    }

    if (student) {
      db.prepare(`
        UPDATE students
        SET name = ?, phone = COALESCE(?, phone), cpf = COALESCE(?, cpf), status = ?,
            mfitt_link = COALESCE(?, mfitt_link), user_id = COALESCE(?, user_id), updated_at = ?
        WHERE id = ?
      `).run(name.trim(), cleanPhone || null, cleanCpf || null, status, mfittLink || null, userId, now, student.id);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(student.id);
    } else {
      db.prepare(`
        INSERT INTO students (id, user_id, name, email, phone, cpf, status, access_active, access_token, mfitt_link, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
      `).run(studentId, userId, name.trim(), cleanEmail, cleanPhone || null, cleanCpf || null, status, accessToken, mfittLink || null, now, now);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
    }

    // Ensure anamnesis record exists
    const existingAnamnesis = db.prepare('SELECT id FROM anamneses WHERE student_id = ?').get(student.id);
    if (!existingAnamnesis) {
      db.prepare(`
        INSERT INTO anamneses (id, student_id, status, current_step, created_at, updated_at)
        VALUES (?, ?, 'aguardando', 1, ?, ?)
      `).run(uuidv4(), student.id, now, now);
    }

    // Sync to Supabase
    supabaseSync.upsertStudent(student);

    return res.json({
      success: true,
      message: 'Aluno cadastrado e acesso configurado com sucesso!',
      student,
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

    let student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const now = new Date().toISOString();

    let supabaseUserId = null;
    if (supabase) {
      try {
        const { data: userList } = await supabase.auth.admin.listUsers();
        const existingSbUser = userList?.users?.find(u => u.email === student.email);

        if (existingSbUser) {
          await supabase.auth.admin.updateUserById(existingSbUser.id, { password });
          supabaseUserId = existingSbUser.id;
        } else {
          const { data: newUser } = await supabase.auth.admin.createUser({
            email: student.email,
            password,
            email_confirm: true,
            user_metadata: { name: student.name, role: 'aluno' }
          });
          supabaseUserId = newUser?.user?.id;
        }
      } catch (sbErr) {
        console.error('[SUPABASE SET PASSWORD ERROR]', sbErr.message);
      }
    }

    let profile = db.prepare('SELECT * FROM profiles WHERE email = ?').get(student.email);
    let userId = student.user_id || supabaseUserId;

    if (profile) {
      db.prepare('UPDATE profiles SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, now, profile.id);
      userId = profile.id;
    } else {
      userId = userId || uuidv4();
      db.prepare(`
        INSERT INTO profiles (id, name, email, password_hash, role, phone, cpf, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'aluno', ?, ?, ?, ?)
      `).run(userId, student.name, student.email, hash, student.phone, student.cpf, now, now);
    }

    db.prepare('UPDATE students SET user_id = ?, updated_at = ? WHERE id = ?').run(userId, now, student.id);
    student = db.prepare('SELECT * FROM students WHERE id = ?').get(student.id);

    supabaseSync.upsertStudent(student);

    return res.json({
      success: true,
      message: `Senha do aluno ${student.name} definida com sucesso!`,
      student,
    });
  } catch (error) {
    console.error('[SET STUDENT PASSWORD ERROR]', error);
    return res.status(500).json({ error: 'Erro ao definir senha do aluno' });
  }
});

// Generate / Get Secure Invite Link for Student
router.get('/:id/invite-link', authenticateToken, requireGestor, (req, res) => {
  try {
    const { id } = req.params;
    let student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);

    if (!student) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }

    if (!student.access_token) {
      const newToken = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');
      db.prepare('UPDATE students SET access_token = ?, updated_at = ? WHERE id = ?').run(newToken, new Date().toISOString(), id);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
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
