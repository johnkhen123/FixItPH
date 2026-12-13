/**
 * Google Maps helpers that need no API key and no billing:
 * plain embed/search URLs, the browser Geolocation API, and free
 * OpenStreetMap Nominatim reverse geocoding (with a raw lat, lng fallback).
 */

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/** Silay City, Negros Occidental: the default map center and search bias. */
export const SILAY_CENTER = { lat: 10.7898, lng: 122.9696 };

/** Readable "12.34567, 123.45678" text used when geocoding is unavailable. */
export function formatCoords(latitude, longitude, digits = 5) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';
  return `${latitude.toFixed(digits)}, ${longitude.toFixed(digits)}`;
}

// "10.78985, 122.96962" or "10.78985,122.96962" anywhere in the text.
const COORDINATE_PAIR = /(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/;
const COORDINATE_PAIR_ALL = /(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/g;

/** The written part of a location, without the "(lat, lng)" tail. */
export function stripCoordinates(value) {
  return clean(value)
    .replace(COORDINATE_PAIR_ALL, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .trim();
}

/**
 * Reads a "lat, lng" pair out of a location string such as
 * "Azuncion Street, Zone 4, Silay (10.78985, 122.96962)".
 * Returns null when the text holds no usable pair.
 */
export function parseCoordinates(value) {
  const text = clean(value);
  if (!text) return null;
  const match = text.match(COORDINATE_PAIR);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/**
 * Google Maps query text. Exact coordinates win over the written address, so the
 * map drops one pin on the spot instead of searching for nearby businesses.
 */
function mapsQuery(location) {
  const coords = parseCoordinates(location);
  return coords ? `${coords.lat},${coords.lng}` : clean(location);
}

/** Opens the Google Maps app / website on a phone: used for directions. */
export function mapsSearchUrl(location) {
  const coords = parseCoordinates(location);
  if (coords) return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
  const q = clean(location);
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
}

/** Key-free map preview for an <iframe>. t=k keeps it on satellite view. */
export function mapsEmbedUrl(location, zoom = 16) {
  const q = mapsQuery(location);
  return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&t=k&z=${zoom}&output=embed` : '';
}

/** Nominatim's address object -> a short, readable place name. */
function readablePlace(data) {
  const a = data?.address || {};
  const spot = a.building || a.amenity || a.shop || a.tourism || a.leisure || a.office;
  const street = a.road || a.pedestrian || a.footway || a.path;
  const locality = a.neighbourhood || a.suburb || a.village || a.hamlet;
  const city = a.city || a.town || a.municipality || a.county;
  const region = a.state || a.province;
  const parts = [
    [spot, street].filter(Boolean).join(', '),
    locality,
    city,
    region,
  ]
    .filter(Boolean)
    // Skip repeats such as "Talisay, Talisay".
    .filter((part, i, all) => all.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === i);
  if (parts.length) return parts.join(', ');
  const display = clean(data?.display_name);
  return display ? display.split(',').slice(0, 3).join(',').trim() : '';
}

/**
 * Free OpenStreetMap Nominatim place search, biased to Silay City so "Public
 * Market" finds the one nearby instead of a market in another province.
 * Returns { lat, lng, label } or null. Never throws.
 */
export async function searchPlace(query, { timeoutMs = 6000 } = {}) {
  const q = clean(query);
  if (q.length < 3) return null;

  const pad = 0.35;
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: '6',
    countrycodes: 'ph',
    addressdetails: '1',
    q,
    // Nominatim viewbox order: left, top, right, bottom (longitude first).
    viewbox: [
      SILAY_CENTER.lng - pad,
      SILAY_CENTER.lat + pad,
      SILAY_CENTER.lng + pad,
      SILAY_CENTER.lat - pad,
    ].join(','),
    bounded: '0',
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error('Place search failed');
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return null;

    const hits = list
      .map((item) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        return {
          item,
          lat,
          lng,
          // Closest to Silay City wins, so the map stays where residents expect.
          distance: Math.hypot(lat - SILAY_CENTER.lat, lng - SILAY_CENTER.lng),
        };
      })
      .filter((hit) => Number.isFinite(hit.lat) && Number.isFinite(hit.lng))
      .filter((hit) => Math.abs(hit.lat) <= 90 && Math.abs(hit.lng) <= 180)
      .sort((a, b) => a.distance - b.distance);
    if (!hits.length) return null;

    const best = hits[0];
    return { lat: best.lat, lng: best.lng, label: readablePlace(best.item) || '' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Turns coordinates into a place name. Never throws: if the network is offline,
 * Nominatim is rate-limited or the reply is unusable, it returns "lat, lng".
 */
export async function reverseGeocode(latitude, longitude, { timeoutMs = 6000 } = {}) {
  const fallback = formatCoords(latitude, longitude);
  if (!fallback) return '';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Reverse geocoding failed');
    const data = await res.json();
    return readablePlace(data) || fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

/** Promise wrapper around navigator.geolocation.getCurrentPosition. */
export function getCurrentCoordinates(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000, ...options },
    );
  });
}

/** Plain-language message for each GeolocationPositionError code. */
export function geolocationErrorMessage(err) {
  if (err?.code === 1) {
    return 'Location access is blocked. Tap the lock icon in your browser’s address bar, allow location, then try again — or type the place below.';
  }
  if (err?.code === 2) {
    return 'We could not find your location right now. Please try again in a moment, or type the place below.';
  }
  if (err?.code === 3) {
    return 'Finding your location took too long. Please try again, or type the place below.';
  }
  return 'Your device could not share its location. Please type the place below instead.';
}
