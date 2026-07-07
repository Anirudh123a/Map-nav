const NOMINATIM_URL = "https://nominatim.openstreetmap.org";
const USER_AGENT = import.meta.env.VITE_NOMINATIM_USER_AGENT || "trailhead-nav-app";

/**
 * Search for places by free text (name, address, landmark).
 * Also accepts raw "lat,lng" style input and short-circuits to a single result.
 */
export async function searchPlaces(query, { limit = 6, viewbox, signal } = {}) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const coordMatch = trimmed.match(/^(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coordMatch) {
    const [, lat, lng] = coordMatch;
    return [
      {
        id: `coord-${lat}-${lng}`,
        title: `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
        subtitle: "Dropped pin (coordinates)",
        lat: Number(lat),
        lng: Number(lng),
      },
    ];
  }

  const params = new URLSearchParams({
    q: trimmed,
    format: "jsonv2",
    addressdetails: "1",
    limit: String(limit),
  });
  if (viewbox) params.set("viewbox", viewbox);

  const res = await fetch(`${NOMINATIM_URL}/search?${params.toString()}`, {
    headers: { "Accept-Language": "en", "User-Agent": USER_AGENT },
    signal,
  });
  if (!res.ok) throw new Error(`Nominatim search failed: ${res.status}`);
  const data = await res.json();

  return data.map((item) => ({
    id: item.place_id,
    title: item.display_name.split(",")[0],
    subtitle: item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
    type: item.type,
  }));
}

/** Reverse geocode a lat/lng into a human-readable address. */
export async function reverseGeocode(lat, lng, { signal } = {}) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "jsonv2",
  });
  const res = await fetch(`${NOMINATIM_URL}/reverse?${params.toString()}`, {
    headers: { "Accept-Language": "en", "User-Agent": USER_AGENT },
    signal,
  });
  if (!res.ok) throw new Error(`Nominatim reverse geocode failed: ${res.status}`);
  const data = await res.json();
  return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
