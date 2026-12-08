import jwt from 'jsonwebtoken';
import supabase from '../db/supabaseClient.js';

const JWT_SECRET = process.env.JWT_SECRET || 'rodrigo_freitas_alivia_dor_fitness_secret_2026_jwt_token';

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

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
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
