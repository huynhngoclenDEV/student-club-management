import { supabase } from '../supabase';
import type { Event, EventInput } from '../types';
import { formDataToObject, uploadImage } from './storage';

type EventRow = {
  id: number;
  title: string;
  description: string;
  club_id: number;
  start_date: string;
  end_date: string;
  location: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
  clubs?: { name: string } | { name: string }[] | null;
};

function mapEvent(row: EventRow): Event {
  const club = Array.isArray(row.clubs) ? row.clubs[0] : row.clubs;
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    clubId: Number(row.club_id),
    clubName: club?.name ?? '',
    startDate: row.start_date,
    endDate: row.end_date,
    location: row.location ?? '',
    image: row.image ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function parseEventInput(input: FormData | EventInput) {
  if (input instanceof FormData) {
    const obj = formDataToObject(input);
    const imageFile = obj.image instanceof File ? obj.image : undefined;
    const image = imageFile ? await uploadImage(imageFile, 'events') : undefined;
    return {
      title: String(obj.title ?? ''),
      description: String(obj.description ?? ''),
      club_id: Number(obj.clubId),
      start_date: String(obj.startDate),
      end_date: String(obj.endDate),
      location: obj.location ? String(obj.location) : null,
      ...(image ? { image } : {}),
    };
  }

  const image = input.image ? await uploadImage(input.image, 'events') : undefined;
  return {
    title: input.title,
    description: input.description,
    club_id: input.clubId,
    start_date: input.startDate,
    end_date: input.endDate,
    location: input.location || null,
    ...(image ? { image } : {}),
  };
}

export const eventApi = {
  getEvents: async ({
    page = 1,
    limit = 10,
    search = '',
    clubId,
    startDate,
    endDate,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    clubId?: number;
    startDate?: string;
    endDate?: string;
  }) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('events')
      .select('*, clubs(name)', { count: 'exact' })
      .order('start_date', { ascending: true })
      .range(from, to);

    if (search) query = query.ilike('title', `%${search}%`);
    if (clubId) query = query.eq('club_id', clubId);
    if (startDate) query = query.gte('start_date', startDate);
    if (endDate) query = query.lte('end_date', endDate);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return {
      events: (data as EventRow[] | null)?.map(mapEvent) ?? [],
      total: count ?? 0,
    };
  },

  getEvent: async (id: number) => {
    const { data, error } = await supabase
      .from('events')
      .select('*, clubs(name)')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return mapEvent(data as EventRow);
  },

  createEvent: async (eventData: FormData | EventInput) => {
    const payload = await parseEventInput(eventData);
    const { data, error } = await supabase.from('events').insert(payload).select('*, clubs(name)').single();
    if (error) throw new Error(error.message);
    return mapEvent(data as EventRow);
  },

  updateEvent: async (id: number, eventData: FormData | EventInput) => {
    const payload = await parseEventInput(eventData);
    const { data, error } = await supabase
      .from('events')
      .update(payload)
      .eq('id', id)
      .select('*, clubs(name)')
      .single();
    if (error) throw new Error(error.message);
    return mapEvent(data as EventRow);
  },

  deleteEvent: async (id: number) => {
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  getUpcomingEvents: async (limit: number = 5) => {
    const { data, error } = await supabase
      .from('events')
      .select('*, clubs(name)')
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data as EventRow[] | null)?.map(mapEvent) ?? [];
  },

  getClubEvents: async (clubId: number) => {
    const { data, error } = await supabase
      .from('events')
      .select('*, clubs(name)')
      .eq('club_id', clubId)
      .order('start_date', { ascending: false });

    if (error) throw new Error(error.message);
    return (data as EventRow[] | null)?.map(mapEvent) ?? [];
  },
};
