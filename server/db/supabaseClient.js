import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

export const supabase = (supabaseUrl && supabaseServiceKey)
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

if (supabase) {
  console.log('[SUPABASE] Cliente Supabase configurado com sucesso para conexão em nuvem.');
} else {
  console.log('[SUPABASE] Credenciais SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configuradas no .env. Operando em modo de banco local.');
}

export default supabase;
