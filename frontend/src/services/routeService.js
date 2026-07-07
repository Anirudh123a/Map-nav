const ORS_URL = "https://api.openrouteservice.org/v2/directions";
const ORS_KEY = import.meta.env.VITE_ORS_API_KEY;

/**
 * Fetch the best driving route between two points.
 * Returns distance/duration plus a decoded [lat, lng] polyline ready for
 * react-leaflet's <Polyline>, and the raw step-by-step maneuvers.
 */
export async function getRoute(origin, destination, { profile = "driving-car", signal } = {}) {
  if (!ORS_KEY) {
    throw new Error(
      "Missing VITE_ORS_API_KEY — get a free key at https://openrouteservice.org/dev/#/signup and add it to your .env"
    );
  }

  const body = {
    coordinates: [
      [origin.lng, origin.lat],
      [destination.lng, destination.lat],
    ],
    instructions: true,
    geometry_simplify: false,
  };

  const res = await fetch(`${ORS_URL}/${profile}/geojson`, {
    method: "POST",
    headers: {
      Authorization: ORS_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`OpenRouteService error ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const feature = data.features?.[0];
  if (!feature) throw new Error("No route found between those two points.");

  const summary = feature.properties.summary; // { distance (m), duration (s) }
  const segments = feature.properties.segments || [];
  const steps = segments.flatMap((seg) =>
    (seg.steps || []).map((step) => ({
      instruction: step.instruction,
      distanceMeters: step.distance,
      durationSeconds: step.duration,
      wayPoints: step.way_points,
      name: step.name,
      type: step.type,
    }))
  );

  // GeoJSON coordinates are [lng, lat] — flip for Leaflet's [lat, lng]
  const coordinates = feature.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

  return {
    geometry: feature.geometry,
    coordinates,
    distanceMeters: summary.distance,
    durationSeconds: summary.duration,
    steps,
  };
}

/** Haversine distance in meters between two {lat,lng} points — used for reroute checks. */
export function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Perpendicular-ish distance from a point to the nearest vertex of a polyline (good enough for reroute triggers). */
export function distanceToRoute(point, coordinates) {
  let min = Infinity;
  for (const [lat, lng] of coordinates) {
    const d = distanceMeters(point, { lat, lng });
    if (d < min) min = d;
  }
  return min;
}
