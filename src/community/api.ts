import { BUCKET, supabase, type Profile, type Sticker } from './supabase'

/** Data access for the community pages. Every call assumes `supabase` is configured. */
const db = () => {
  if (!supabase) throw new Error('community-disabled')
  return supabase
}

const STICKER_FIELDS = '*, owner:profiles!stickers_owner_id_fkey(username, display_name, avatar_url)'
export const PAGE_SIZE = 24

export type Sort = 'popular' | 'recent'

export async function listStickers({ sort, page = 0, ownerId }: { sort: Sort; page?: number; ownerId?: string }) {
  let q = db().from('stickers').select(STICKER_FIELDS)
  if (ownerId) q = q.eq('owner_id', ownerId)
  else q = q.eq('hidden', false)
  q = sort === 'popular' ? q.order('likes_count', { ascending: false }).order('created_at', { ascending: false }) : q.order('created_at', { ascending: false })
  const { data, error } = await q.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
  if (error) throw error
  return data as Sticker[]
}

export async function getSticker(id: string) {
  const { data, error } = await db().from('stickers').select(STICKER_FIELDS).eq('id', id).maybeSingle()
  if (error) throw error
  return data as Sticker | null
}

export async function getProfileByUsername(username: string) {
  const { data, error } = await db().from('profiles').select('*').eq('username', username).maybeSingle()
  if (error) throw error
  return data as Profile | null
}

export async function getProfile(id: string) {
  const { data, error } = await db().from('profiles').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as Profile | null
}

export async function updateProfile(id: string, fields: Pick<Profile, 'username' | 'display_name' | 'bio'>) {
  const { error } = await db().from('profiles').update(fields).eq('id', id)
  if (error) throw error
}

/** Which of `ids` the signed-in user has liked. */
export async function likedIds(userId: string, ids: string[]) {
  if (!ids.length) return new Set<string>()
  const { data, error } = await db().from('likes').select('sticker_id').eq('user_id', userId).in('sticker_id', ids)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.sticker_id as string))
}

export async function setLike(userId: string, stickerId: string, liked: boolean) {
  const q = liked
    ? db().from('likes').insert({ user_id: userId, sticker_id: stickerId })
    : db().from('likes').delete().eq('user_id', userId).eq('sticker_id', stickerId)
  const { error } = await q
  if (error && error.code !== '23505') throw error // already liked: fine
}

export async function reportSticker(userId: string, stickerId: string, reason: string) {
  const { error } = await db().from('reports').insert({ user_id: userId, sticker_id: stickerId, reason })
  if (error && error.code !== '23505') throw error // already reported by this user: fine
}

export async function countDownload(stickerId: string) {
  await db().rpc('count_download', { sticker: stickerId })
}

export async function publishSticker({ userId, title, mp4, webp, duration }: { userId: string; title: string; mp4: Blob; webp: Blob; duration: number }) {
  const id = crypto.randomUUID()
  const mp4Path = `${userId}/${id}.mp4`
  const webpPath = `${userId}/${id}.webp`
  const storage = db().storage.from(BUCKET)
  const up1 = await storage.upload(mp4Path, mp4, { contentType: 'video/mp4', upsert: false })
  if (up1.error) throw up1.error
  const up2 = await storage.upload(webpPath, webp, { contentType: 'image/webp', upsert: false })
  if (up2.error) {
    await storage.remove([mp4Path])
    throw up2.error
  }
  const { error } = await db()
    .from('stickers')
    .insert({ id, owner_id: userId, title, mp4_path: mp4Path, webp_path: webpPath, duration: Math.round(duration * 100) / 100 })
  if (error) {
    await storage.remove([mp4Path, webpPath])
    throw error
  }
  return id
}

export async function deleteSticker(s: Pick<Sticker, 'id' | 'mp4_path' | 'webp_path'>) {
  const { error } = await db().from('stickers').delete().eq('id', s.id)
  if (error) throw error
  await db().storage.from(BUCKET).remove([s.mp4_path, s.webp_path])
}

/** Moderation queue: hidden or reported stickers, most reported first. */
export async function listFlagged() {
  const { data, error } = await db()
    .from('stickers')
    .select(STICKER_FIELDS)
    .or('hidden.eq.true,reports_count.gt.0')
    .order('reports_count', { ascending: false })
    .limit(100)
  if (error) throw error
  return data as Sticker[]
}

export async function restoreSticker(id: string) {
  const r1 = await db().from('reports').delete().eq('sticker_id', id)
  if (r1.error) throw r1.error
  const { error } = await db().from('stickers').update({ hidden: false, reports_count: 0 }).eq('id', id)
  if (error) throw error
}

export async function hideSticker(id: string) {
  const { error } = await db().from('stickers').update({ hidden: true }).eq('id', id)
  if (error) throw error
}
