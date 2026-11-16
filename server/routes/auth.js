import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'rodrigo_freitas_alivia_dor_fitness_secret_2026_jwt_token';

// Login (Gestor or Aluno)
router.post('/login', (req, res) => {
  try {
    const { email, password, targetRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }

    const user = db.prepare('SELECT * FROM profiles WHERE email = ?').get(email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    // Role restriction check based on login origin
    if (targetRole === 'aluno' && user.role !== 'aluno') {
      return res.status(403).json({ 
        error: 'Acesso negado: Este portal é exclusivo para alunos da consultoria. O acesso administrativo deve ser realizado pela rota privada.' 
      });
    }

    if (targetRole === 'gestor' && user.role !== 'gestor') {
      return res.status(403).json({ 
        error: 'Acesso negado: Esta rota é restrita exclusivamente ao administrador/gestor da plataforma.' 
      });
    }

    if (!user.password_hash) {
      return res.status(401).json({ 
        error: 'Sua conta ainda não possui senha cadastrada. Utilize o link enviado ao seu e-mail para ativar seu acesso.' 
      });
    }

    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    // Check student status if role is aluno
    let student = null;
    if (user.role === 'aluno') {
      student = db.prepare('SELECT * FROM students WHERE user_id = ? OR email = ?').get(user.id, user.email);
      if (student && student.access_active === 0) {
        return res.status(403).json({ error: 'Seu acesso à consultoria está temporariamente suspenso. Entre em contato com o suporte.' });
      }
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        studentId: student ? student.id : null,
      },
    });
  } catch (error) {
    console.error('[AUTH LOGIN ERROR]', error);
    return res.status(500).json({ error: 'Erro interno ao realizar login' });
  }
});

// Current User Profile
router.get('/me', authenticateToken, (req, res) => {
  try {
    let student = null;
    if (req.user.role === 'aluno') {
      student = db.prepare('SELECT * FROM students WHERE user_id = ? OR email = ?').get(req.user.id, req.user.email);
    }

    return res.json({
      user: req.user,
      student,
    });
  } catch (error) {
    console.error('[AUTH ME ERROR]', error);
    return res.status(500).json({ error: 'Erro ao carregar dados do usuário' });
  }
});

// Verify Access Token for Student (used for direct Anamnese access & password setting)
router.get('/verify-access-token/:token', (req, res) => {
  try {
    const { token } = req.params;
    const student = db.prepare('SELECT * FROM students WHERE access_token = ?').get(token);

    if (!student) {
      return res.status(404).json({ error: 'Token de acesso não encontrado ou expirado' });
    }

    const user = student.user_id ? db.prepare('SELECT id, has_password FROM (SELECT id, (password_hash IS NOT NULL) as has_password FROM profiles WHERE id = ?)').get(student.user_id) : null;

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        cpf: student.cpf,
        status: student.status,
      },
      hasAccount: !!(user && user.has_password),
    });
  } catch (error) {
    console.error('[VERIFY ACCESS TOKEN ERROR]', error);
    return res.status(500).json({ error: 'Erro ao verificar token' });
  }
});

// Set Password / Activate Account for Student
router.post('/setup-password', (req, res) => {
  try {
    const { accessToken, password } = req.body;

    if (!accessToken || !password) {
      return res.status(400).json({ error: 'Token e nova senha são obrigatórios' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres' });
    }

    const student = db.prepare('SELECT * FROM students WHERE access_token = ?').get(accessToken);
    if (!student) {
      return res.status(404).json({ error: 'Token de acesso inválido' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const now = new Date().toISOString();

    let profile = db.prepare('SELECT * FROM profiles WHERE email = ?').get(student.email.toLowerCase().trim());

    if (profile) {
      db.prepare(`
        UPDATE profiles 
        SET password_hash = ?, name = ?, phone = ?, cpf = ?, updated_at = ?
        WHERE id = ?
      `).run(hash, student.name, student.phone, student.cpf, now, profile.id);
    } else {
      const profileId = uuidv4();
      db.prepare(`
        INSERT INTO profiles (id, name, email, password_hash, role, phone, cpf, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'aluno', ?, ?, ?, ?)
      `).run(profileId, student.name, student.email.toLowerCase().trim(), hash, student.phone, student.cpf, now, now);

      profile = { id: profileId, name: student.name, email: student.email, role: 'aluno' };
    }

    // Link student to profile
    db.prepare('UPDATE students SET user_id = ?, updated_at = ? WHERE id = ?').run(profile.id, now, student.id);

    // Generate JWT
    const token = jwt.sign(
      { id: profile.id, email: student.email, role: 'aluno' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Senha definida com sucesso!',
      token,
      user: {
        id: profile.id,
        name: student.name,
        email: student.email,
        role: 'aluno',
        studentId: student.id,
      },
    });
  } catch (error) {
    console.error('[SETUP PASSWORD ERROR]', error);
    return res.status(500).json({ error: 'Erro ao cadastrar senha' });
  }
});

export default router;
