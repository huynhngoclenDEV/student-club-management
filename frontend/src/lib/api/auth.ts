import { supabase } from '../supabase';
import type { User } from '../types';

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
}

type ProfileRow = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'USER';
  created_at: string;
  updated_at: string;
};

function mapProfile(row: ProfileRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function ensureProfile(userId: string, fallback?: { email?: string; name?: string }): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return mapProfile(data as ProfileRow);

  // Profile missing (trigger lag / email-confirm flow) — create from auth metadata
  const email = fallback?.email;
  const name = fallback?.name || (email ? email.split('@')[0] : 'User');
  if (!email) throw new Error('Profile not found. Please try logging in again.');

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, email, name, role: 'USER' },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (insertError) throw new Error(insertError.message);
  return mapProfile(created as ProfileRow);
}

export const authApi = {
  login: async (data: LoginData) => {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error) throw new Error(error.message);
    if (!authData.user) throw new Error('Login failed');

    const metaName =
      typeof authData.user.user_metadata?.name === 'string'
        ? authData.user.user_metadata.name
        : undefined;

    const user = await ensureProfile(authData.user.id, {
      email: authData.user.email ?? data.email,
      name: metaName,
    });
    return { user, token: authData.session?.access_token ?? '' };
  },

  register: async (data: RegisterData) => {
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { name: data.name },
      },
    });

    if (error) throw new Error(error.message);
    if (!authData.user) throw new Error('Registration failed');

    // Email confirmation enabled → no session until confirmed
    if (!authData.session) {
      throw new Error(
        'Đăng ký thành công. Vui lòng xác nhận email (hoặc tắt Confirm email trong Supabase Auth) rồi đăng nhập.'
      );
    }

    const user = await ensureProfile(authData.user.id, {
      email: data.email,
      name: data.name,
    });

    // Keep display name in sync
    if (user.name !== data.name) {
      await supabase.from('profiles').update({ name: data.name }).eq('id', authData.user.id);
      user.name = data.name;
    }

    return { user, token: authData.session.access_token };
  },

  logout: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  getCurrentUser: async (): Promise<User | null> => {
    const { data: sessionData } = await supabase.auth.getSession();
    const sessionUser = sessionData.session?.user;
    if (!sessionUser) return null;

    const metaName =
      typeof sessionUser.user_metadata?.name === 'string'
        ? sessionUser.user_metadata.name
        : undefined;

    try {
      return await ensureProfile(sessionUser.id, {
        email: sessionUser.email,
        name: metaName,
      });
    } catch {
      return null;
    }
  },
};
