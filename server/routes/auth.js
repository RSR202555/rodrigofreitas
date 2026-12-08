import express from 'express';
import jwt from 'jsonwebtoken';
import supabase, { formatStudentRow } from '../db/supabaseClient.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import {
  ensureSupabaseAuthUser,
  verifyPasswordWithSupabase,
} from '../services/supabaseAuthHelper.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'rodrigo_freitas_alivia_dor_fitness_secret_2026_jwt_token';

// Login (Gestor or Aluno)
router.post('/login', async (req, res) => {
  try {
    const { email, password, targetRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let authUser = await verifyPasswordWithSupabase(cleanEmail, password);

    // Bootstrap initial admin from environment variables if not yet created in Supabase Auth
    const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const configuredAdminPass = process.env.ADMIN_INITIAL_PASSWORD || '';
    const configuredAdminName = process.env.ADMIN_NAME || 'Rodrigo Freitas';

    if (
      !authUser &&
      targetRole === 'gestor' &&
      configuredAdminEmail &&
      configuredAdminPass &&
      cleanEmail === configuredAdminEmail &&
      password === configuredAdminPass
    ) {
      const { data: existingAdminProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (!existingAdminProfile) {
        await ensureSupabaseAuthUser({
          email: cleanEmail,
          password,
          name: configuredAdminName,
          role: 'gestor',
        });
        authUser = await verifyPasswordWithSupabase(cleanEmail, password);
      }
    }

    if (!authUser) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    let { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!profile) {
      const fallbackRole =
        configuredAdminEmail && cleanEmail === configuredAdminEmail
          ? 'gestor'
          : authUser.user_metadata?.role || 'aluno';
      const { data: createdProfile, error: upsertErr } = await supabase
        .from('profiles')
        .upsert({
          id: authUser.id,
          name: authUser.user_metadata?.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          role: fallbackRole,
          phone: authUser.user_metadata?.phone || null,
          updated_at: new Date().toISOString(),
        })
        .select('*')
        .single();
      if (upsertErr) throw upsertErr;
      profile = createdProfile;
    }

    if (targetRole === 'aluno' && profile.role !== 'aluno') {
      return res.status(403).json({
        error: 'Acesso negado: Este portal é exclusivo para alunos da consultoria. O acesso administrativo deve ser realizado pela rota privada.',
      });
    }

    if (targetRole === 'gestor' && profile.role !== 'gestor') {
      return res.status(403).json({
        error: 'Acesso negado: Esta rota é restrita exclusivamente ao administrador/gestor da plataforma.',
      });
    }

    let student = null;
    if (profile.role === 'aluno') {
      const { data: studentRow } = await supabase
        .from('students')
        .select('*')
        .or(`user_id.eq.${profile.id},email.eq.${cleanEmail}`)
        .limit(1)
        .maybeSingle();

      student = formatStudentRow(studentRow);
      if (student && student.access_active === 0) {
        return res.status(403).json({
          error: 'Seu acesso à consultoria está temporariamente suspenso. Entre em contato com o suporte.',
        });
      }
    }

    const token = jwt.sign(
      { id: profile.id, email: profile.email, role: profile.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        phone: profile.phone,
        studentId: student ? student.id : null,
      },
    });
  } catch (error) {
    console.error('[AUTH LOGIN ERROR]', error);
    return res.status(500).json({ error: 'Erro interno ao realizar login' });
  }
});

// Current User Profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    let student = null;
    if (req.user.role === 'aluno') {
      const { data: studentRow } = await supabase
        .from('students')
        .select('*')
        .or(`user_id.eq.${req.user.id},email.eq.${req.user.email}`)
        .limit(1)
        .maybeSingle();
      student = formatStudentRow(studentRow);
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
router.get('/verify-access-token/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('access_token', token)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Token de acesso não encontrado ou expirado' });
    }

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        cpf: student.cpf,
        status: student.status,
      },
      hasAccount: Boolean(student.user_id),
    });
  } catch (error) {
    console.error('[VERIFY ACCESS TOKEN ERROR]', error);
    return res.status(500).json({ error: 'Erro ao verificar token' });
  }
});

// Set Password / Activate Account for Student
router.post('/setup-password', async (req, res) => {
  try {
    const { accessToken, password } = req.body;

    if (!accessToken || !password) {
      return res.status(400).json({ error: 'Token e nova senha são obrigatórios' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres' });
    }

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('access_token', accessToken)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Token de acesso inválido' });
    }

    const profile = await ensureSupabaseAuthUser({
      email: student.email,
      password,
      name: student.name,
      role: 'aluno',
      phone: student.phone,
      cpf: student.cpf,
    });

    const now = new Date().toISOString();
    await supabase
      .from('students')
      .update({ user_id: profile.id, updated_at: now })
      .eq('id', student.id);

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
