import { supabase } from '../supabase';
import type { Club, Member, ClubInput } from '../types';
import { formDataToObject, uploadImage } from './storage';

type ClubRow = {
  id: number;
  name: string;
  description: string;
  image: string | null;
  facebook_url: string | null;
  type: 'STUDENT' | 'FACULTY';
  faculty: string | null;
  created_at: string;
  updated_at: string;
  members?: { count: number }[];
  events?: { count: number }[];
};

function mapClub(row: ClubRow): Club {
  return {
    id: Number(row.id),
    name: row.name,
    description: row.description,
    image: row.image ?? undefined,
    facebookUrl: row.facebook_url ?? undefined,
    type: row.type,
    faculty: row.faculty ?? undefined,
    memberCount: row.members?.[0]?.count ?? 0,
    eventCount: row.events?.[0]?.count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function parseClubInput(input: FormData | ClubInput): Promise<{
  payload: {
    name: string;
    description: string;
    facebook_url?: string | null;
    type: 'STUDENT' | 'FACULTY';
    faculty?: string | null;
    image?: string;
  };
}> {
  if (input instanceof FormData) {
    const obj = formDataToObject(input);
    const imageFile = obj.image instanceof File ? obj.image : undefined;
    const image = imageFile ? await uploadImage(imageFile, 'clubs') : undefined;
    return {
      payload: {
        name: String(obj.name ?? ''),
        description: String(obj.description ?? ''),
        facebook_url: obj.facebookUrl ? String(obj.facebookUrl) : null,
        type: (obj.type as 'STUDENT' | 'FACULTY') || 'STUDENT',
        faculty: obj.faculty ? String(obj.faculty) : null,
        ...(image ? { image } : {}),
      },
    };
  }

  const image = input.image ? await uploadImage(input.image, 'clubs') : undefined;
  return {
    payload: {
      name: input.name,
      description: input.description,
      facebook_url: input.facebookUrl || null,
      type: input.type,
      faculty: input.faculty || null,
      ...(image ? { image } : {}),
    },
  };
}

export const clubApi = {
  getClubs: async ({ page = 1, limit = 10, search = '', type = '' }) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('clubs')
      .select('*, members(count), events(count)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (search) query = query.ilike('name', `%${search}%`);
    if (type) query = query.eq('type', type as 'STUDENT' | 'FACULTY');

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return {
      clubs: (data as ClubRow[] | null)?.map(mapClub) ?? [],
      total: count ?? 0,
    };
  },

  listClubNames: async (): Promise<string[]> => {
    // PostgREST default max_rows (~1000) applies; sufficient for campus-scale club counts.
    const { data, error } = await supabase.from('clubs').select('name').limit(5000);
    if (error) throw new Error(error.message);
    return ((data as { name: string }[] | null) ?? []).map((r) => r.name);
  },

  getClub: async (id: number) => {
    const { data, error } = await supabase
      .from('clubs')
      .select('*, members(count), events(count)')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return mapClub(data as ClubRow);
  },

  createClub: async (clubData: FormData | ClubInput) => {
    const { payload } = await parseClubInput(clubData);
    const { data, error } = await supabase.from('clubs').insert(payload).select().single();
    if (error) throw new Error(error.message);
    return mapClub({ ...(data as ClubRow), members: [{ count: 0 }], events: [{ count: 0 }] });
  },

  updateClub: async (id: number, clubData: FormData | ClubInput) => {
    const { payload } = await parseClubInput(clubData);
    const { data, error } = await supabase.from('clubs').update(payload).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return mapClub({ ...(data as ClubRow), members: [{ count: 0 }], events: [{ count: 0 }] });
  },

  deleteClub: async (id: number) => {
    const { error } = await supabase.from('clubs').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  getClubMembers: async (clubId: number) => {
    const { data, error } = await supabase
      .from('members')
      .select('id, user_id, club_id, role, joined_at, profiles:user_id(id, name, email)')
      .eq('club_id', clubId);

    if (error) throw new Error(error.message);

    type MemberJoin = {
      id: number;
      user_id: string;
      club_id: number;
      role: string;
      joined_at: string;
      profiles: { id: string; name: string; email: string } | { id: string; name: string; email: string }[] | null;
    };

    return ((data as MemberJoin[] | null) ?? []).map((m): Member => {
      const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        id: Number(m.id),
        userId: m.user_id,
        clubId: Number(m.club_id),
        role: m.role,
        joinedAt: m.joined_at,
        user: profile
          ? { id: profile.id, name: profile.name, email: profile.email }
          : undefined,
      };
    });
  },

  addClubMember: async (clubId: number, userId: string, role: string = 'member') => {
    const { data, error } = await supabase
      .from('members')
      .insert({ club_id: clubId, user_id: userId, role })
      .select()
      .single();

    if (error) throw new Error(error.message);

    const row = data as {
      id: number;
      user_id: string;
      club_id: number;
      role: string;
      joined_at: string;
    };

    return {
      id: Number(row.id),
      userId: row.user_id,
      clubId: Number(row.club_id),
      role: row.role,
      joinedAt: row.joined_at,
    } satisfies Member;
  },

  removeClubMember: async (clubId: number, userId: string) => {
    const { error } = await supabase.from('members').delete().eq('club_id', clubId).eq('user_id', userId);
    if (error) throw new Error(error.message);
  },
};
