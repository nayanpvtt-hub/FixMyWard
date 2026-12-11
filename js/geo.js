/**
 * FixMyWard Geospatial & Duplicate Detection Engine (Build Plan Section 7.1)
 */

export const CENTER = [16.4291, 74.5861];
export const DUPLICATE_RADIUS_METERS = 150;

/**
 * Great-circle distance using Haversine formula (Section 7.1)
 */
export function distanceMeters(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
  const R = 6371000;
  const rad = d => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Finds unresolved complaints with the same category within 150 meters
 */
export const findDuplicates = (draft, all = []) => {
  if (!draft || !draft.category || !draft.location) return [];
  return all
    .filter(c => c.category === draft.category && c.status !== 'Resolved' && c.location)
    .map(c => ({
      ...c,
      distance: distanceMeters(draft.location, c.location)
    }))
    .filter(c => c.distance <= DUPLICATE_RADIUS_METERS)
    .sort((a, b) => a.distance - b.distance);
};

/**
 * Reverse geocode latitude and longitude to human address via Nominatim
 */
export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const resp = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!resp.ok) throw new Error('Geocoding service unavailable');
    const data = await resp.json();
    return data.display_name || `Near ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch (e) {
    return `Location coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}
