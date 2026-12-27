import { api } from '@/lib/api'

/**
 * Tags, folders and custom domains: the three things a link can be attached to.
 * They share a shape (an owned, named row the dashboard lists and filters by),
 * so they share a module.
 */

export const TAG_COLORS = [
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
  'indigo',
  'neutral',
] as const

export type TagColor = (typeof TAG_COLORS)[number]

export interface Tag {
  id: number
  name: string
  color: TagColor
  link_count?: number
  created_at?: string
}

export interface Folder {
  id: number
  name: string
  link_count?: number
  created_at?: string
}

export interface CustomDomain {
  id: number
  domain: string
  verification_token: string
  verification_host: string
  verified_at?: string | null
  link_count?: number
  created_at?: string
}

/**
 * Tailwind cannot see class names built at runtime, so every colour a tag can
 * take is written out here in full.
 */
export const TAG_COLOR_CLASSES: Record<TagColor, string> = {
  emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  sky: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  teal: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  neutral: 'bg-neutral-800 text-neutral-400 border-neutral-700/40',
}

export function tagColorClass(color: string): string {
  return TAG_COLOR_CLASSES[color as TagColor] ?? TAG_COLOR_CLASSES.neutral
}

export const tagsApi = {
  list: async (): Promise<Tag[]> => (await api.get('/tags')).tags ?? [],
  create: (name: string, color: TagColor): Promise<Tag> => api.post('/tags', { name, color }),
  update: (id: number, name: string, color: TagColor): Promise<Tag> =>
    api.put(`/tags/${id}`, { name, color }),
  remove: (id: number) => api.delete(`/tags/${id}`),
}

export const foldersApi = {
  list: async (): Promise<Folder[]> => (await api.get('/folders')).folders ?? [],
  create: (name: string): Promise<Folder> => api.post('/folders', { name }),
  update: (id: number, name: string): Promise<Folder> => api.put(`/folders/${id}`, { name }),
  remove: (id: number) => api.delete(`/folders/${id}`),
}

export const domainsApi = {
  list: async (): Promise<CustomDomain[]> => (await api.get('/domains')).domains ?? [],
  create: (domain: string): Promise<CustomDomain> => api.post('/domains', { domain }),
  verify: (id: number): Promise<CustomDomain> => api.post(`/domains/${id}/verify`),
  remove: (id: number) => api.delete(`/domains/${id}`),
}

export function isVerified(domain: CustomDomain): boolean {
  return !!domain.verified_at
}
