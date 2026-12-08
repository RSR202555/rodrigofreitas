import supabase, { createAuthClient } from '../db/supabaseClient.js';

/**
 * Finds an existing Supabase Auth user by email (paginating safely if needed).
 */
export async function findAuthUserByEmail(email) {
  const cleanEmail = email.toLowerCase().trim();
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (profile?.id) {
    const { data, error } = await supabase.auth.admin.getUserById(profile.id);
    if (!error && data?.user) {
      return data.user;
    }
  }

  let page = 1;
  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    const match = data.users.find((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (match) return match;
    if (data.users.length < 200) break;
    page += 1;
  }

  return null;
}

/**
 * Ensures a user exists in Supabase Auth + public.profiles with the given password and metadata.
 */
export async function ensureSupabaseAuthUser({ email, password, name, role = 'aluno', phone = null, cpf = null }) {
  const cleanEmail = email.toLowerCase().trim();
  const now = new Date().toISOString();
  const existingUser = await findAuthUserByEmail(cleanEmail);

  let userId;
  if (existingUser) {
    const updatePayload = {
      email_confirm: true,
      user_metadata: {
        ...(existingUser.user_metadata || {}),
        name: name || existingUser.user_metadata?.name || cleanEmail.split('@')[0],
        role,
        ...(phone ? { phone } : {}),
      },
    };
    if (password) {
      updatePayload.password = password;
    }
    const { data, error } = await supabase.auth.admin.updateUserById(existingUser.id, updatePayload);
    if (error) throw error;
    userId = data.user.id;
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        name: name || cleanEmail.split('@')[0],
        role,
        ...(phone ? { phone } : {}),
      },
    });
    if (error) throw error;
    userId = data.user.id;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        name: name || cleanEmail.split('@')[0],
        email: cleanEmail,
        role,
        phone: phone || null,
        cpf: cpf || null,
        updated_at: now,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (profileError) throw profileError;
  return profile;
}

/**
 * Verifies user credentials against Supabase Auth using an isolated client.
 */
export async function verifyPasswordWithSupabase(email, password) {
  const authClient = createAuthClient();
  if (!authClient) {
    throw new Error('Cliente de autenticação Supabase não configurado.');
  }
  const { data, error } = await authClient.auth.signInWithPassword({
    email: email.toLowerCase().trim(),
    password,
  });
  if (error || !data?.user) {
    return null;
  }
  return data.user;
}

