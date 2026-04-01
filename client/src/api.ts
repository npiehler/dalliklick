import type { User, ImageRecord, Sequence, SequenceSummary, UserSummary, GridSize, RevealMode, GameMode } from './types';

export interface SequenceInput {
  title: string;
  is_public: boolean;
  grid_size: GridSize;
  reveal_mode: RevealMode;
  auto_speed_ms: number;
  game_mode: GameMode;
  countdown_s: number;
  image_ids: number[];
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  isFormData = false,
): Promise<T> {
  const headers: Record<string, string> = { ...authHeaders() };
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: isFormData
      ? (body as FormData)
      : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Anfrage fehlgeschlagen');
  return data as T;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: User }>('POST', '/auth/login', { email, password }),
    register: (username: string, email: string, password: string) =>
      request<{ token: string; user: User }>('POST', '/auth/register', { username, email, password }),
    me: () => request<{ user: User }>('GET', '/auth/me'),
  },

  images: {
    list: () => request<{ images: ImageRecord[] }>('GET', '/images'),
    upload: (formData: FormData) =>
      request<{ image: ImageRecord }>('POST', '/images/upload', formData, true),
    delete: (id: number) => request<{ message: string }>('DELETE', `/images/${id}`),
  },

  sequences: {
    public: () => request<{ sequences: SequenceSummary[] }>('GET', '/sequences/public'),
    mine: () => request<{ sequences: SequenceSummary[] }>('GET', '/sequences/mine'),
    get: (id: number | string) => request<{ sequence: Sequence }>('GET', `/sequences/${id}`),
    create: (data: SequenceInput) =>
      request<{ sequence: Sequence }>('POST', '/sequences', data),
    update: (id: number, data: SequenceInput) =>
      request<{ sequence: Sequence }>('PUT', `/sequences/${id}`, data),
    delete: (id: number) => request<{ message: string }>('DELETE', `/sequences/${id}`),
  },

  users: {
    list: () => request<{ users: UserSummary[] }>('GET', '/users'),
    create: (data: { username: string; email: string; password: string; role: string }) =>
      request<{ user: UserSummary }>('POST', '/users', data),
    setRole: (id: number, role: string) =>
      request<{ user: UserSummary }>('PUT', `/users/${id}/role`, { role }),
    delete: (id: number) => request<{ message: string }>('DELETE', `/users/${id}`),
  },
};
