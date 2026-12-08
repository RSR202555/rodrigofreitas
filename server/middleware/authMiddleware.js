import jwt from 'jsonwebtoken';
import supabase, { findStudentByUserOrEmail } from '../db/supabaseClient.js';

/**
 * Returns the configured JWT signing secret; fails closed when missing.
 */
export function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  return secret || null;
}

export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Token de autenticação não fornecido' });
    }

    if (!supabase) {
      return res.status(500).json({ error: 'Banco de dados Supabase não configurado no servidor.' });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      console.error('[AUTH MIDDLEWARE] JWT_SECRET não configurado no servidor.');
      return res.status(500).json({ error: 'Configuração de segurança ausente no servidor' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch {
      return res.status(403).json({ error: 'Sessão expirada ou token inválido' });
    }

    const { data: user, error } = await supabase
      .from('profiles')
      .select('id, name, email, role, phone, cpf')
      .eq('id', decoded.id)
      .maybeSingle();

    if (error || !user) {
      return res.status(403).json({ error: 'Usuário não encontrado' });
    }

    if (user.role === 'aluno') {
      const student = await findStudentByUserOrEmail(user.id, user.email);
      if (student && (student.access_active === false || student.access_active === 0)) {
        return res.status(403).json({
          error: 'Seu acesso à consultoria está temporariamente suspenso. Entre em contato com o suporte.',
        });
      }
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[AUTH MIDDLEWARE ERROR]', err);
    return res.status(500).json({ error: 'Erro interno na autenticação' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: `Acesso negado: requer perfil ${role}` });
    }
    next();
  };
}

export const requireGestor = requireRole('gestor');
export const requireAluno = requireRole('aluno');
