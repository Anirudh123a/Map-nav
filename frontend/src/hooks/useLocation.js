import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentPosition, watchPosition, isGeolocationSupported } from "../services/locationService";

/**
 * Tracks the browser's live GPS position.
 * `active` controls whether watchPosition is running (pause when not navigating
 * to save battery, per the "battery-efficient GPS tracking" requirement).
 */
export function useLocation({ active = true } = {}) {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [permission, setPermission] = useState("prompt"); // 'granted' | 'denied' | 'prompt'
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    if (!isGeolocationSupported()) {
      setError(new Error("Geolocation is not supported by this browser."));
      return;
    }
    // Best-effort permission read; not all browsers support the Permissions API for geolocation.
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((status) => {
        setPermission(status.state);
        status.onchange = () => setPermission(status.state);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!active) {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      return;
    }

    let cancelled = false;
    getCurrentPosition()
      .then((pos) => !cancelled && setPosition(pos))
      .catch((err) => !cancelled && setError(err));

    unsubscribeRef.current = watchPosition(
      (pos) => {
        setPosition(pos);
        setError(null);
        setPermission("granted");
      },
      (err) => setError(err)
    );

    return () => {
      cancelled = true;
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
    };
  }, [active]);

  const refresh = useCallback(async () => {
    try {
      const pos = await getCurrentPosition();
      setPosition(pos);
      setError(null);
      return pos;
    } catch (err) {
      setError(err);
      throw err;
    }
  }, []);

  return { position, error, permission, refresh };
}
