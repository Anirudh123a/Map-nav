/** Thin, promise/callback-friendly wrapper around the browser Geolocation API. */

export const GEO_ERROR_MESSAGES = {
  1: "Location permission denied. Enable it in your browser settings to navigate.",
  2: "Location is currently unavailable. Check your GPS/network connection.",
  3: "Location request timed out. Retrying…",
};

export function isGeolocationSupported() {
  return typeof navigator !== "undefined" && "geolocation" in navigator;
}

export function getCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(normalizePosition(pos)),
      (err) => reject(new Error(GEO_ERROR_MESSAGES[err.code] || err.message)),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 2000, ...options }
    );
  });
}

/**
 * Starts continuously watching the user's position.
 * Returns an unsubscribe function.
 */
export function watchPosition(onUpdate, onError, options = {}) {
  if (!isGeolocationSupported()) {
    onError?.(new Error("Geolocation is not supported by this browser."));
    return () => {};
  }
  const watchId = navigator.geolocation.watchPosition(
    (pos) => onUpdate(normalizePosition(pos)),
    (err) => onError?.(new Error(GEO_ERROR_MESSAGES[err.code] || err.message)),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 1000, ...options }
  );
  return () => navigator.geolocation.clearWatch(watchId);
}

function normalizePosition(pos) {
  const { latitude, longitude, accuracy, speed, heading, altitude } = pos.coords;
  return {
    lat: latitude,
    lng: longitude,
    accuracy,
    speed: speed ?? null, // meters/second
    heading: heading ?? null, // degrees, null if device is stationary
    altitude: altitude ?? null,
    timestamp: pos.timestamp,
  };
}

/* ---------------- Favorites & recent searches (localStorage) ---------------- */

const FAVORITES_KEY = "trailhead:favorites";
const RECENTS_KEY = "trailhead:recent-searches";

function readList(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
function writeList(key, list) {
  localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
}

export function getFavorites() {
  return readList(FAVORITES_KEY);
}
export function addFavorite(place) {
  const list = readList(FAVORITES_KEY).filter((p) => p.id !== place.id);
  writeList(FAVORITES_KEY, [place, ...list]);
  return getFavorites();
}
export function removeFavorite(id) {
  writeList(FAVORITES_KEY, readList(FAVORITES_KEY).filter((p) => p.id !== id));
  return getFavorites();
}

export function getRecentSearches() {
  return readList(RECENTS_KEY);
}
export function addRecentSearch(place) {
  const list = readList(RECENTS_KEY).filter((p) => p.id !== place.id);
  writeList(RECENTS_KEY, [place, ...list]);
  return getRecentSearches();
}
