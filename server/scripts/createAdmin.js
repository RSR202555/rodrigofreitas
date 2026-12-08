import dotenv from 'dotenv';
import supabase from '../db/supabaseClient.js';
import { ensureSupabaseAuthUser } from '../services/supabaseAuthHelper.js';

dotenv.config();

export async function createOrUpdateAdmin({ name, email, password, phone = null }) {
  if (!supabase) {
    throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY devem estar configuradas.');
  }
  const cleanEmail = email.toLowerCase().trim();
  console.log(`[ADMIN CREATION] Criando/atualizando administrador no Supabase: ${cleanEmail}...`);

  const profile = await ensureSupabaseAuthUser({
    email: cleanEmail,
    password,
    name,
    role: 'gestor',
    phone,
  });

  console.log(`[ADMIN CREATION] Administrador ${cleanEmail} pronto para acesso!`);
  return { success: true, email: cleanEmail, supabaseUserId: profile.id };
}

if (process.argv[1]?.endsWith('createAdmin.js')) {
  const name = process.argv[2] || process.env.ADMIN_NAME || 'Rodrigo Freitas';
  const email = process.argv[3] || process.env.ADMIN_EMAIL || 'rodrigo@aliviador.com.br';
  const password = process.argv[4] || process.env.ADMIN_INITIAL_PASSWORD || 'admin123';

  createOrUpdateAdmin({ name, email, password })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
