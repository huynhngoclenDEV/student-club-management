import { supabase } from '../supabase';
import type { User } from '../types';

export type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'USER';
};

export type UpdateUserInput = Partial<Omit<CreateUserInput, 'password'>> & {
  password?: string;
};

function mapUser(row: {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'USER';
  created_at: string;
  updated_at: string;
}): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const userApi = {
  getUsers: async ({ page = 1, limit = 10, search = '' }) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return {
      users: ((data as Parameters<typeof mapUser>[0][] | null) ?? []).map(mapUser),
      total: count ?? 0,
    };
  },

  getUser: async (id: string) => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
    if (error) throw new Error(error.message);
    return mapUser(data as Parameters<typeof mapUser>[0]);
  },

  /**
   * Creates a user via signUp. Temporarily switches session to the new user,
   * updates role, then restores the admin session.
   */
  createUser: async (userData: CreateUserInput) => {
    const { data: currentSession } = await supabase.auth.getSession();
    const adminSession = currentSession.session;
    if (!adminSession) throw new Error('Not authenticated');

    const { data: authData, error } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
      options: { data: { name: userData.name } },
    });

    if (error) throw new Error(error.message);
    if (!authData.user) throw new Error('Failed to create user');

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .update({ name: userData.name, role: userData.role })
      .eq('id', authData.user.id)
      .select()
      .single();

    // Restore admin session
    await supabase.auth.setSession({
      access_token: adminSession.access_token,
      refresh_token: adminSession.refresh_token,
    });

    if (profileError) throw new Error(profileError.message);
    return mapUser(profile as Parameters<typeof mapUser>[0]);
  },

  updateUser: async (id: string, userData: UpdateUserInput) => {
    const payload: { name?: string; email?: string; role?: 'ADMIN' | 'USER' } = {};
    if (userData.name !== undefined) payload.name = userData.name;
    if (userData.email !== undefined) payload.email = userData.email;
    if (userData.role !== undefined) payload.role = userData.role;

    const { data, error } = await supabase.from('profiles').update(payload).eq('id', id).select().single();
    if (error) throw new Error(error.message);

    // Password changes for other users require the service role (Admin API).
    // Skip silently here; use Supabase Dashboard to reset passwords if needed.
    if (userData.password) {
      console.warn('Password update for other users requires Supabase Admin API / Dashboard.');
    }

    return mapUser(data as Parameters<typeof mapUser>[0]);
  },

  deleteUser: async (id: string) => {
    // Deletes profile; auth user cleanup should be done in Dashboard or via service role.
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};
