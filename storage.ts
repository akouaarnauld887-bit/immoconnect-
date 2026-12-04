export interface StorageUploadResult {
  path: string;
  publicUrl: string;
}

const BUCKET = 'media';

/**
 * Uploads a file to Supabase Storage and returns its public URL.
 * Files are stored under a user-scoped folder so RLS object policies can be simple.
 */
export async function uploadFile(file: File, userId: string): Promise<StorageUploadResult> {
  const ext = file.name.split('.').pop() ?? 'bin';
  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error } = await supabaseStorageUpload(path, file);
  if (error) throw error;

  const { data } = await supabaseStoragePublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

import { supabase } from '@/lib/supabase';

function supabaseStorageUpload(path: string, file: File) {
  return supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
}

function supabaseStoragePublicUrl(path: string) {
  return supabase.storage.from(BUCKET).getPublicUrl(path);
}

export function getPublicUrl(path: string): string {
  if (path.startsWith('http')) return path;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
