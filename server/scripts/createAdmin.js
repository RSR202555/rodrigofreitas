import supabase from '../db/supabaseClient.js';
import db from '../db/database.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

export async function createOrUpdateAdmin({ name, email, password, phone = null }) {
  const cleanEmail = email.toLowerCase().trim();
  const now = new Date().toISOString();

  console.log(`[ADMIN CREATION] Criando/atualizando administrador: ${cleanEmail}...`);

  let supabaseUserId = null;

  // 1. Supabase Cloud Auth creation
  if (supabase) {
    try {
      // Check if user already exists in Supabase Auth
      const { data: userList } = await supabase.auth.admin.listUsers();
      const existingUser = userList?.users?.find(u => u.email === cleanEmail);

      if (existingUser) {
        console.log(`[SUPABASE] Usuário ${cleanEmail} já existe no Supabase Auth. Atualizando senha e metadados...`);
        const { data, error } = await supabase.auth.admin.updateUserById(existingUser.id, {
          password: password,
          user_metadata: { name, role: 'gestor', phone },
        });
        if (error) throw error;
        supabaseUserId = existingUser.id;
      } else {
        console.log(`[SUPABASE] Cadastrando novo usuário administrador no Supabase Auth...`);
        const { data, error } = await supabase.auth.admin.createUser({
          email: cleanEmail,
          password: password,
          email_confirm: true,
          user_metadata: { name, role: 'gestor', phone },
        });
        if (error) throw error;
        supabaseUserId = data.user.id;
      }

      // Upsert in public.profiles on Supabase
      if (supabaseUserId) {
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: supabaseUserId,
          name: name,
          email: cleanEmail,
          role: 'gestor',
          phone: phone,
          updated_at: now,
        });
        if (profileError) console.error('[SUPABASE PROFILE ERROR]', profileError.message);
        else console.log('[SUPABASE] Perfil de gestor vinculado em public.profiles.');
      }
    } catch (err) {
      console.error('[SUPABASE AUTH ADMIN ERROR]', err.message);
    }
  }

  // 2. Local Database sync
  const localId = supabaseUserId || 'admin-rodrigo';
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);

  const existingLocal = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
  if (existingLocal) {
    db.prepare(`
      UPDATE profiles 
      SET name = ?, password_hash = ?, role = 'gestor', phone = COALESCE(?, phone), updated_at = ?
      WHERE id = ?
    `).run(name, hash, phone, now, existingLocal.id);
  } else {
    db.prepare(`
      INSERT INTO profiles (id, name, email, password_hash, role, phone, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'gestor', ?, ?, ?)
    `).run(localId, name, cleanEmail, hash, phone, now, now);
  }

  console.log(`[ADMIN CREATION] Administrador ${cleanEmail} pronto para acesso!`);
  return { success: true, email: cleanEmail, supabaseUserId };
}

// If run from command line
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
