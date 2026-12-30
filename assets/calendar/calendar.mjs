// Shared with the public website. No sessions, participant data or location permissions.
export const CALENDAR_TITLE = 'Calendario de carreras Argentina';
export const CALENDAR_SUBTITLE = 'Calle, Trail y Ultra. Explorá y mantenete actualizado con las mejores competencias.';
export const CATEGORIES = [{ value: 'all', label: 'Todas' }, { value: 'calle', label: 'Calle' }, { value: 'trail', label: 'Trail' }, { value: 'ultra', label: 'Ultra' }];
export const DISTANCES = [{ value: 'all', label: 'Todas las distancias' }, { value: 'short', label: 'Hasta 10 km' }, { value: 'medium', label: 'Más de 10 a 21,1 km' }, { value: 'half-marathon', label: 'Media Maratón (21 km)' }, { value: 'long', label: 'Más de 21,1 a 42,195 km' }, { value: 'marathon', label: 'Maratón (42 km)' }, { value: 'ultra', label: 'Más de 42,195 km' }];
export const RADII = [50, 100, 200, 500];
export function validPoint(point) {
  return !!point && typeof point.latitude === 'number' && Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 && typeof point.longitude === 'number' && Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}
export function distanceBetween(a, b) {
  if (!validPoint(a) || !validPoint(b)) return null;
  const rad = n => n * Math.PI / 180;
  const v = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(Math.min(1, v)), Math.sqrt(Math.max(0, 1 - v)));
}
export function distanceMatches(km, range) {
  const n = Number(km);
  if (!Number.isFinite(n) || n <= 0) return false;
  if (range === 'short') return n <= 10;
  // Calendars commonly store rounded 21K/42K or the official course length.
  if (range === 'half-marathon') return n >= 21 && n <= 21.1;
  if (range === 'marathon') return n >= 42 && n <= 42.195;
  if (range === 'medium') return n > 10 && n <= 21.1;
  if (range === 'long') return n > 21.1 && n <= 42.195;
  if (range === 'ultra') return n > 42.195;
  return range === 'all';
}
export function modalityCategory(event, distance) {
  if (distance.race_category) return distance.race_category;
  if (event.race_format !== 'stages' && Number(distance.distance_km) > 42.195) return 'ultra';
  return event.race_category || null;
}
export function eventCategories(event) {
  const modes = event.race_event_distances || [];
  return [...new Set(modes.length ? modes.map(d => modalityCategory(event, d)).filter(Boolean) : [event.race_category].filter(Boolean))];
}
export function matchingDistances(event, filters) {
  return (event.race_event_distances || []).filter(d => (filters.category === 'all' || modalityCategory(event, d) === filters.category) && distanceMatches(d.distance_km, filters.distance));
}
export function filterCalendar(events, filters) {
  return events.filter(event => {
    const hasModes = event.race_event_distances?.length;
    if (hasModes ? !matchingDistances(event, filters).length : !(filters.distance === 'all' && (filters.category === 'all' || event.race_category === filters.category))) return false;
    if (filters.radius !== null) {
      const km = distanceBetween(filters.origin, event);
      if (km === null || km > filters.radius) return false;
    }
    return true;
  }).sort((a, b) => a.event_date.localeCompare(b.event_date) || a.name.localeCompare(b.name, 'es'));
}
export function safeHttpUrl(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null; } catch { return null; }
}
