import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey || '';

export const supabase = (supabaseUrl && supabaseServiceKey)
  ? createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
  : null;

/**
 * Creates an isolated Supabase client for password verification without mutating the admin client session.
 */
export function createAuthClient() {
  const authKey = supabaseAnonKey || supabaseServiceKey;
  if (!supabaseUrl || !authKey) {
    return null;
  }
  return createClient(supabaseUrl, authKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Normalizes a student row from Postgres so access_active matches the numeric flag (1/0) expected by the API/UI.
 */
export function formatStudentRow(row) {
  if (!row) return null;
  return {
    ...row,
    access_active: row.access_active === false || row.access_active === 0 ? 0 : 1,
  };
}

/**
 * Safely locates a student by linked user_id first, then by normalized email without PostgREST filter interpolation.
 */
export async function findStudentByUserOrEmail(userId, email) {
  if (!supabase) return null;
  if (userId) {
    const { data: byUser } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle();
    if (byUser) return byUser;
  }
  if (email) {
    const { data: byEmail } = await supabase
      .from('students')
      .select('*')
      .eq('email', String(email).toLowerCase().trim())
      .limit(1)
      .maybeSingle();
    if (byEmail) return byEmail;
  }
  return null;
}

/**
 * Resolves the public frontend base URL for redirects, invite links, and Mercado Pago webhooks.
 */
export function getClientUrl(req) {
  const configuredUrl = (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
  const isLocalConfigured =
    !configuredUrl || configuredUrl.includes('localhost') || configuredUrl.includes('127.0.0.1');

  if (configuredUrl && !isLocalConfigured) {
    return configuredUrl;
  }

  const forwardedHost = req?.headers?.['x-forwarded-host']?.split(',')[0]?.trim();
  const host = forwardedHost || req?.headers?.host || '';
  const isLocalHost = !host || host.includes('localhost') || host.includes('127.0.0.1');

  if (host && !isLocalHost) {
    const forwardedProto = req?.headers?.['x-forwarded-proto']?.split(',')[0]?.trim();
    const protocol = forwardedProto || 'https';
    return `${protocol}://${host}`;
  }

  const origin = (req?.headers?.origin || '').trim().replace(/\/+$/, '');
  if (origin) {
    return origin;
  }

  if (configuredUrl) {
    return configuredUrl;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return 'http://localhost:5173';
}

if (supabase) {
  console.log('[SUPABASE] Cliente Supabase configurado com sucesso para conexão em nuvem.');
} else {
  console.log('[SUPABASE] Credenciais SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configuradas no .env. Operando em modo de banco local.');
}

export default supabase;
