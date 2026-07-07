import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MapView from "../components/MapView.jsx";
import RoutePolyline from "../components/RoutePolyline.jsx";
import DriverMarker from "../components/DriverMarker.jsx";
import SearchBox from "../components/SearchBox.jsx";
import FloatingControls from "../components/FloatingControls.jsx";
import BottomPanel from "../components/BottomPanel.jsx";
import Dashboard from "../components/Dashboard.jsx";
import { useLocation as useGeoLocation } from "../hooks/useLocation.js";
import { useNavigation } from "../hooks/useNavigation.js";
import { useSocket } from "../hooks/useSocket.js";
import { emitWithAck } from "../services/socketService.js";
import { bearingBetween } from "../utils/format.js";

function randomId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

const LOCATION_PUSH_INTERVAL_MS = 1000;

export default function DriverPage() {
  const params = useParams();
  const { position, error: geoError } = useGeoLocation({ active: true });
  const { socket, connected } = useSocket();

  const driverId = useMemo(() => localStorage.getItem("trailhead:driverId") || randomId("driver"), []);
  useEffect(() => {
    localStorage.setItem("trailhead:driverId", driverId);
  }, [driverId]);

  const [tripId] = useState(params.tripId || randomId("trip"));
  const customerId = useMemo(() => randomId("customer"), []);

  const [destination, setDestination] = useState(null);
  const [destinationLabel, setDestinationLabel] = useState("");
  const [theme, setTheme] = useState("dark");
  const [following, setFollowing] = useState(true);
  const [tripStatus, setTripStatus] = useState("idle"); // idle | in_progress | paused | completed
  const mapRef = useRef(null);
  const lastPositionRef = useRef(null);
  const pushTimerRef = useRef(null);

  const origin = position ? { lat: position.lat, lng: position.lng } : null;
  const { route, remainingDistanceMeters, remainingSeconds, arrived } = useNavigation({
    origin,
    destination,
    currentPosition: origin,
    enabled: !!destination,
  });

  // Join as a driver as soon as the socket is up
  useEffect(() => {
    if (!connected) return;
    emitWithAck("driver:join", { driverId }).catch((err) => console.error("[driver:join]", err));
  }, [connected, driverId]);

  useEffect(() => {
    if (following && position && mapRef.current) {
      mapRef.current.flyTo([position.lat, position.lng], 16);
    }
  }, [position, following]);

  let heading = position?.heading ?? 0;
  if (!heading && lastPositionRef.current && position) heading = bearingBetween(lastPositionRef.current, position);
  useEffect(() => {
    if (position) lastPositionRef.current = position;
  }, [position]);

  // Push live GPS to the backend once per second while a trip is in progress
  useEffect(() => {
    clearInterval(pushTimerRef.current);
    if (tripStatus !== "in_progress") return;

    pushTimerRef.current = setInterval(() => {
      if (!position) return;
      socket.emit("driver:location", {
        driverId,
        tripId,
        lat: position.lat,
        lng: position.lng,
        heading,
        speed: position.speed,
        accuracy: position.accuracy,
        timestamp: Date.now(),
      });
      socket.emit("trip:progress", {
        tripId,
        remainingDistanceMeters,
        remainingSeconds,
        etaTimestamp: Date.now() + (remainingSeconds || 0) * 1000,
      });
    }, LOCATION_PUSH_INTERVAL_MS);

    return () => clearInterval(pushTimerRef.current);
  }, [tripStatus, position, heading, remainingDistanceMeters, remainingSeconds, socket, driverId, tripId]);

  useEffect(() => {
    if (arrived && tripStatus === "in_progress") {
      handleStop("completed");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived]);

  const handleStart = async () => {
    if (!destination || !origin) return;
    try {
      await emitWithAck("trip:start", {
        tripId,
        driverId,
        customerId,
        origin: { ...origin, address: "Driver start" },
        destination: { ...destination, address: destinationLabel },
        route: route ? { geometry: route.geometry, distanceMeters: route.distanceMeters, durationSeconds: route.durationSeconds } : null,
      });
      setTripStatus("in_progress");
    } catch (err) {
      console.error("[trip:start] failed", err);
    }
  };

  const handlePause = () => setTripStatus("paused");

  const handleStop = async (finalStatus = "cancelled") => {
    try {
      await emitWithAck("trip:status", { tripId, status: finalStatus });
    } catch (err) {
      console.error("[trip:status] failed", err);
    }
    setTripStatus(finalStatus === "completed" ? "completed" : "idle");
  };

  const trackingLink = `${window.location.origin}/track/${tripId}`;

  return (
    <div className="app-shell">
      <div className="map-layer" data-map-theme={theme}>
        <MapView ref={mapRef} center={origin ? [origin.lat, origin.lng] : [12.9716, 77.5946]} theme={theme}>
          {route && <RoutePolyline coordinates={route.coordinates} origin={origin} destination={destination} />}
          {position && <DriverMarker position={position} heading={heading} label="Driver" />}
        </MapView>
      </div>

      <div className="overlay-top">
        <Link to="/" className="brand-mark glass" style={{ padding: "8px 12px", borderRadius: 12, width: "fit-content" }}>
          <span className="brand-mark__glyph" />
          Trailhead · Driver
        </Link>
        <SearchBox
          placeholder="Set delivery destination"
          onSelect={(place) => {
            setDestination({ lat: place.lat, lng: place.lng });
            setDestinationLabel(place.title);
          }}
        />
        {tripStatus === "in_progress" && (
          <div className="nav-banner glass">
            <div className="nav-banner__icon">📍</div>
            <div>
              <div className="nav-banner__distance">Sharing live location</div>
              <div className="nav-banner__instruction">
                Track link: <span className="mono">{trackingLink}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <FloatingControls
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        following={following}
        onToggleFollow={() => setFollowing((f) => !f)}
        onRecenter={() => position && mapRef.current?.flyTo([position.lat, position.lng], 16)}
        onFullscreen={() => document.documentElement.requestFullscreen?.()}
        showRouteControls={false}
      />

      {geoError && (
        <div className="error-state">
          <p>{geoError.message}</p>
        </div>
      )}

      <BottomPanel>
        <Dashboard
          position={position}
          connected={connected}
          navigationStatus={destination ? (arrived ? "arrived" : "navigating") : "idle"}
          remainingDistanceMeters={remainingDistanceMeters}
          remainingSeconds={remainingSeconds}
          tripStatus={tripStatus}
          onStart={handleStart}
          onPause={handlePause}
          onStop={() => handleStop("cancelled")}
        />
      </BottomPanel>
    </div>
  );
}
