import { useCallback, useEffect, useRef, useState } from "react";
import { getRoute, distanceMeters, distanceToRoute } from "../services/routeService";

const REROUTE_THRESHOLD_METERS = 45; // how far off-route before we recompute
const ARRIVAL_THRESHOLD_METERS = 30;

/**
 * Drives turn-by-turn navigation: fetches the initial route, then as
 * `currentPosition` streams in, tracks how far along the polyline the user
 * is, updates remaining distance/ETA, surfaces the next maneuver, and
 * automatically reroutes if the user strays off the planned path.
 */
export function useNavigation({ origin, destination, currentPosition, enabled = true }) {
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progressIndex, setProgressIndex] = useState(0);
  const [arrived, setArrived] = useState(false);

  const abortRef = useRef(null);
  const rerouteInFlight = useRef(false);

  const fetchRoute = useCallback(
    async (from, to) => {
      if (!from || !to) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      try {
        const r = await getRoute(from, to, { signal: controller.signal });
        setRoute(r);
        setProgressIndex(0);
        setArrived(false);
      } catch (err) {
        if (err.name !== "AbortError") setError(err);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initial fetch whenever origin/destination change
  useEffect(() => {
    if (!enabled || !origin || !destination) return;
    fetchRoute(origin, destination);
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, destination?.lat, destination?.lng]);

  // Track progress + trigger reroute as live position streams in
  useEffect(() => {
    if (!enabled || !route || !currentPosition) return;

    const { coordinates } = route;

    // Search forward from the last known index for the closest vertex (cheap + robust for monotonic travel)
    let bestIdx = progressIndex;
    let bestDist = Infinity;
    const searchStart = Math.max(0, progressIndex - 5);
    const searchEnd = Math.min(coordinates.length, progressIndex + 60);
    for (let i = searchStart; i < searchEnd; i++) {
      const [lat, lng] = coordinates[i];
      const d = distanceMeters(currentPosition, { lat, lng });
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== progressIndex) setProgressIndex(bestIdx);

    // Off-route check -> reroute from current position to the original destination
    if (bestDist > REROUTE_THRESHOLD_METERS && !rerouteInFlight.current) {
      rerouteInFlight.current = true;
      fetchRoute(currentPosition, destination).finally(() => {
        rerouteInFlight.current = false;
      });
      return;
    }

    // Arrival check
    const distToDest = distanceMeters(currentPosition, destination);
    if (distToDest < ARRIVAL_THRESHOLD_METERS) setArrived(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPosition, route, enabled]);

  // Derive remaining distance/time + next maneuver from progressIndex
  let remainingDistanceMeters = route?.distanceMeters ?? null;
  let remainingSeconds = route?.durationSeconds ?? null;
  let nextStep = route?.steps?.[0] ?? null;
  let roadName = nextStep?.name || null;

  if (route) {
    const { coordinates, steps, distanceMeters: totalDist, durationSeconds: totalDur } = route;
    let remaining = 0;
    for (let i = progressIndex; i < coordinates.length - 1; i++) {
      remaining += distanceMeters(
        { lat: coordinates[i][0], lng: coordinates[i][1] },
        { lat: coordinates[i + 1][0], lng: coordinates[i + 1][1] }
      );
    }
    remainingDistanceMeters = remaining;
    remainingSeconds = totalDist > 0 ? totalDur * (remaining / totalDist) : 0;

    nextStep = steps.find((s) => s.wayPoints?.[1] >= progressIndex) || steps[steps.length - 1] || null;
    roadName = nextStep?.name || null;
  }

  const distanceToRouteMeters = route ? distanceToRoute(currentPosition || origin, route.coordinates) : null;

  return {
    route,
    loading,
    error,
    progressIndex,
    remainingDistanceMeters,
    remainingSeconds,
    nextStep,
    roadName,
    arrived,
    distanceToRouteMeters,
    recompute: () => fetchRoute(currentPosition || origin, destination),
  };
}
