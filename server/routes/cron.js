import crypto from 'crypto';
import express from 'express';
import supabase from '../db/supabaseClient.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = express.Router();
const cronLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 30,
  message: 'Muitas requisições ao endpoint de cron.',
});

/**
 * Compares two strings in constant time to prevent timing attacks on CRON_SECRET.
 */
function timingSafeEqualStrings(a, b) {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates that the incoming request carries the Bearer token configured in CRON_SECRET.
 */
export function verifyCronAuthorization(req) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (!cronSecret) {
    return { ok: false, status: 500, error: 'CRON_SECRET não configurado no servidor.' };
  }

  const authHeader = typeof req.headers?.authorization === 'string'
    ? req.headers.authorization.trim()
    : '';
  const expectedHeader = `Bearer ${cronSecret}`;

  if (!timingSafeEqualStrings(authHeader, expectedHeader)) {
    return { ok: false, status: 401, error: 'Não autorizado' };
  }

  return { ok: true };
}

/**
 * Executes a lightweight read query in Supabase so the PostgreSQL database registers activity.
 */
export async function pingSupabaseDatabase(db = supabase) {
  if (!db) {
    throw new Error('Cliente Supabase não configurado no servidor.');
  }

  const { error } = await db
    .from('anamnesis_questions')
    .select('id')
    .limit(1);

  if (error) {
    throw error;
  }
}

/**
 * Handles Vercel Cron keep-alive requests so Supabase free-tier projects do not pause due to inactivity.
 */
export async function handleKeepAlive(req, res, db = supabase) {
  res.setHeader('Cache-Control', 'no-store');

  const authResult = verifyCronAuthorization(req);
  if (!authResult.ok) {
    if (authResult.status === 500) {
      console.error('[CRON KEEP-ALIVE] CRON_SECRET não configurado nas variáveis de ambiente.');
    }
    return res.status(authResult.status).json({ error: authResult.error });
  }

  try {
    await pingSupabaseDatabase(db);
    return res.status(200).json({
      status: 'ok',
      database: 'active',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[CRON KEEP-ALIVE ERROR]', err?.message || err);
    return res.status(500).json({
      status: 'error',
      error: 'Falha ao consultar o banco de dados Supabase.',
    });
  }
}

router.get('/keep-alive', cronLimiter, (req, res) => handleKeepAlive(req, res));

export default router;
