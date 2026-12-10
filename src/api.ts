import { decode } from 'base64-arraybuffer';
import { supabase, Child } from './supabase';

export async function loadChildren(): Promise<Child[]> {
  const rows: Child[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('children').select('*').order('name').order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as Child[]));
    if (data.length < 1000) break;
  }
  const paths = rows.map((c) => c.photo_path).filter(Boolean) as string[];
  if (paths.length) {
    const { data } = await supabase.storage.from('photos').createSignedUrls(paths, 60 * 60 * 12);
    const urls = new Map(data?.map((x) => [x.path, x.signedUrl]));
    rows.forEach((c) => { if (c.photo_path) c.photoUrl = urls.get(c.photo_path) ?? undefined; });
  }
  return rows;
}

export type ChildInput = { name: string; dob: string; phone: string; address: string };

export async function saveChild(input: ChildInput, existing: Child | null, photoBase64: string | null) {
  let photo_path = existing?.photo_path ?? null;
  if (photoBase64) {
    photo_path = `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    const up = await supabase.storage.from('photos').upload(photo_path, decode(photoBase64), { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
  }
  const row = { ...input, photo_path };
  const { error } = existing
    ? await supabase.from('children').update(row).eq('id', existing.id)
    : await supabase.from('children').insert(row);
  if (error) throw error;
  if (photoBase64 && existing?.photo_path) await supabase.storage.from('photos').remove([existing.photo_path]);
}

export async function deleteChild(child: Child) {
  const { error } = await supabase.from('children').delete().eq('id', child.id);
  if (error) throw error;
  if (child.photo_path) await supabase.storage.from('photos').remove([child.photo_path]);
}

export async function manageMembers(body: Record<string, unknown>) {
  const { error } = await supabase.functions.invoke('manage-members', { body });
  if (!error) return;
  const detail = await (error as any).context?.json?.().catch(() => null);
  throw new Error(detail?.error ?? error.message);
}
