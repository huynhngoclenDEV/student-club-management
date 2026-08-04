export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'USER';
  createdAt: string;
  updatedAt: string;
}

export interface Club {
  id: number;
  name: string;
  description: string;
  image?: string;
  facebookUrl?: string;
  type?: 'STUDENT' | 'FACULTY';
  faculty?: string;
  memberCount: number;
  eventCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  clubId: number;
  clubName: string;
  startDate: string;
  endDate: string;
  location: string;
  image?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: number;
  userId: string;
  clubId: number;
  role: string;
  joinedAt: string;
  user?: Pick<User, 'id' | 'name' | 'email'>;
  club?: Club;
}

export type ClubInput = {
  name: string;
  description: string;
  facebookUrl?: string;
  type: 'STUDENT' | 'FACULTY';
  faculty?: string;
  image?: File;
};

export type EventInput = {
  title: string;
  description: string;
  clubId: number;
  startDate: string;
  endDate: string;
  location?: string;
  image?: File;
};
