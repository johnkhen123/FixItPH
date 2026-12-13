import { supabase } from './supabaseClient';
import { isValidHttpUrl } from './format';

// Bucket created by storage.sql. Override with VITE_SUPABASE_STORAGE_BUCKET if needed.
export const PHOTO_BUCKET = (import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'fixitph-photos').trim();
// Uploads made before storage.sql runs still land here, so reporting never breaks.
export const LEGACY_BUCKET = 'fixitph-media';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// If Storage is not set up yet, a small photo is embedded in the row instead of being lost.
export const INLINE_FALLBACK_BYTES = 200 * 1024;

const DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i;
const FOLDERS = new Set(['reports', 'proofs']);

export function validateImageFile(file) {
  if (!file) return 'Please choose an image file (JPG, PNG, WEBP or GIF).';
  if (!file.type?.startsWith('image/')) return 'Please choose an image file (JPG, PNG, WEBP or GIF).';
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be 5 MB or smaller.';
  return null;
}

/** An inline base64 image (data URL), e.g. pasted from another app. */
export function isDataImageUrl(value) {
  return DATA_URL_PATTERN.test(String(value || '').trim());
}

/** A photo value the forms accept: an http(s) link or an inline data URL. */
export function isValidPhotoUrl(value) {
  const trimmed = String(value || '').trim();
  return isValidHttpUrl(trimmed) || isDataImageUrl(trimmed);
}

/** Approximate size of the bytes behind a base64 data URL. */
function dataUrlBytes(value) {
  const base64 = String(value || '').split(',')[1] || '';
  return Math.ceil((base64.replace(/\s/g, '').length * 3) / 4);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that photo. Please try another file.'));
    reader.readAsDataURL(file);
  });
}

function safeFolder(folder) {
  return FOLDERS.has(folder) ? folder : 'reports';
}

function objectPath(folder, file) {
  const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  return `${safeFolder(folder)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}

/**
 * Uploads an image to Supabase Storage and returns its public URL.
 * Tries the dedicated photo bucket first, then the original media bucket, so the
 * app keeps working before storage.sql has been run.
 */
export async function uploadImage(file, folder = 'reports') {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);

  const path = objectPath(folder, file);
  const buckets = [...new Set([PHOTO_BUCKET, LEGACY_BUCKET])];
  let lastMessage = '';

  for (const bucket of buckets) {
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
    if (!error) return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    lastMessage = error.message || '';
  }

  throw new Error(`Photo upload failed: ${lastMessage || 'Storage is not available.'}`);
}

/**
 * Turns an ImagePicker value into the URL stored on a report or resolution.
 * - upload: Storage public URL, with a small inline data URL as a last resort
 * - link:   http(s) URL or data: URL typed by the reporter
 * Returns null when no photo was chosen.
 */
export async function resolvePhotoSource(image, folder = 'reports') {
  if (!image) return null;

  if (image.mode === 'url') {
    const url = String(image.url || '').trim();
    if (!url) return null;
    if (isDataImageUrl(url)) {
      if (dataUrlBytes(url) > MAX_IMAGE_BYTES) throw new Error('That embedded photo is larger than 5 MB. Please paste a link to it instead.');
      return url;
    }
    if (!isValidHttpUrl(url)) throw new Error('Please enter a photo link starting with http:// or https://, or an image data URL.');
    return url;
  }

  const file = image.file;
  if (!file) return null;

  try {
    return await uploadImage(file, folder);
  } catch (error) {
    if (file.size <= INLINE_FALLBACK_BYTES) {
      // Storage unavailable: keep the report submittable by inlining the small photo.
      console.warn('[storage] upload failed, storing a small inline photo instead:', error.message);
      return await fileToDataUrl(file);
    }
    throw new Error(
      `${error.message} Storage is not set up yet — run storage.sql in the Supabase SQL editor, choose a photo under 200 KB, or paste a photo link instead.`
    );
  }
}
