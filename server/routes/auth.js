import express from 'express';
import jwt from 'jsonwebtoken';
import supabase, { formatStudentRow, findStudentByUserOrEmail } from '../db/supabaseClient.js';
import { authenticateToken, getJwtSecret } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { isValidEmail } from '../utils/validation.js';
import {
  ensureSupabaseAuthUser,
  findAuthUserByEmail,
  verifyPasswordWithSupabase,
} from '../services/supabaseAuthHelper.js';

const router = express.Router();
const loginLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 20, message: 'Muitas tentativas de login. Aguarde alguns minutos.' });
const setupLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 15, message: 'Muitas tentativas. Aguarde alguns minutos.' });

// Login (Gestor or Aluno)
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password, targetRole } = req.body;

    if (!email || !password || !isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail válido e senha são obrigatórios' });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return res.status(500).json({ error: 'Configuração de segurança ausente no servidor' });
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
      const studentRow = await findStudentByUserOrEmail(profile.id, cleanEmail);

      student = formatStudentRow(studentRow);
      if (student && student.access_active === 0) {
        return res.status(403).json({
          error: 'Seu acesso à consultoria está temporariamente suspenso. Entre em contato com o suporte.',
        });
      }
    }

    const token = jwt.sign(
      { id: profile.id, email: profile.email, role: profile.role },
      jwtSecret,
      { expiresIn: '2d' }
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
      const studentRow = await findStudentByUserOrEmail(req.user.id, req.user.email);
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
router.get('/verify-access-token/:token', setupLimiter, async (req, res) => {
  try {
    const { token } = req.params;
    if (!token || token.length < 16) {
      return res.status(400).json({ error: 'Token de acesso inválido' });
    }

    const { data: student, error } = await supabase
      .from('students')
      .select('id, name, email, status, user_id, access_active')
      .eq('access_token', token)
      .maybeSingle();

    if (error) throw error;
    if (!student) {
      return res.status(404).json({ error: 'Token de acesso não encontrado ou expirado' });
    }

    if (student.access_active === false || student.access_active === 0) {
      return res.status(403).json({ error: 'Acesso suspenso para este aluno' });
    }

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        status: student.status,
      },
      hasAccount: Boolean(student.user_id),
    });
  } catch (error) {
    console.error('[VERIFY ACCESS TOKEN ERROR]', error);
    return res.status(500).json({ error: 'Erro ao verificar token' });
  }
});

// Set Password / Activate Account for Student (first-time activation only)
router.post('/setup-password', setupLimiter, async (req, res) => {
  try {
    const { accessToken, password } = req.body;

    if (!accessToken || typeof accessToken !== 'string' || accessToken.length < 16 || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Token e nova senha são obrigatórios' });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'A senha deve conter entre 6 e 128 caracteres' });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return res.status(500).json({ error: 'Configuração de segurança ausente no servidor' });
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

    if (student.access_active === false || student.access_active === 0) {
      return res.status(403).json({ error: 'Seu acesso à consultoria está temporariamente suspenso.' });
    }

    // Prevent account takeover: block setup-password once an account already exists
    const existingAuthUser = student.user_id ? { id: student.user_id } : await findAuthUserByEmail(student.email);
    if (existingAuthUser) {
      return res.status(403).json({
        error: 'Sua conta já foi ativada anteriormente. Utilize a tela de login para acessar.',
      });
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
      jwtSecret,
      { expiresIn: '2d' }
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
