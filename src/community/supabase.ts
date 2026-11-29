import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/**
 * Supabase client for the community features. Null when the env vars are missing (e.g. a fork
 * without a backend): the editor keeps working and community pages say they're unavailable.
 */
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } }) : null

export const BUCKET = 'stickers'

export const publicUrl = (path: string) => `${url}/storage/v1/object/public/${BUCKET}/${path}`

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  is_admin: boolean
  created_at: string
}

export type Author = Pick<Profile, 'username' | 'display_name' | 'avatar_url'>

export interface Sticker {
  id: string
  owner_id: string
  title: string
  mp4_path: string
  webp_path: string
  duration: number
  likes_count: number
  downloads_count: number
  reports_count: number
  hidden: boolean
  created_at: string
  owner: Author | null
}

/** Allowed usernames; mirrors the check in supabase/migrations/0001_community.sql. */
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/
