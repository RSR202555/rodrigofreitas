import jwt from 'jsonwebtoken';
import db from '../db/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'rodrigo_freitas_alivia_dor_fitness_secret_2026_jwt_token';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Sessão expirada ou token inválido' });
    }

    const user = db.prepare('SELECT id, name, email, role, phone, cpf FROM profiles WHERE id = ?').get(decoded.id);
    if (!user) {
      return res.status(403).json({ error: 'Usuário não encontrado' });
    }

    req.user = user;
    next();
  });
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
