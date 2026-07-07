import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MapView from "../components/MapView.jsx";
import RoutePolyline from "../components/RoutePolyline.jsx";
import DriverMarker from "../components/DriverMarker.jsx";
import FloatingControls from "../components/FloatingControls.jsx";
import BottomPanel from "../components/BottomPanel.jsx";
import LiveTracker from "../components/LiveTracker.jsx";
import { useSocket } from "../hooks/useSocket.js";
import { emitWithAck } from "../services/socketService.js";
import { bearingBetween } from "../utils/format.js";

function geoJsonToLatLng(geometry) {
  if (!geometry?.coordinates) return [];
  return geometry.coordinates.map(([lng, lat]) => [lat, lng]);
}

export default function CustomerPage() {
  const { tripId: tripIdParam } = useParams();
  const navigate = useNavigate();
  const { socket, connected } = useSocket();

  const [tripIdInput, setTripIdInput] = useState("");
  const [trip, setTrip] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [progress, setProgress] = useState({});
  const [status, setStatus] = useState("created");
  const [theme, setTheme] = useState("dark");
  const [following, setFollowing] = useState(true);
  const mapRef = useRef(null);
  const lastLocRef = useRef(null);

  useEffect(() => {
    if (!tripIdParam || !connected) return;
    emitWithAck("trip:subscribe", { tripId: tripIdParam }).catch((err) =>
      console.error("[trip:subscribe] failed", err)
    );
  }, [tripIdParam, connected]);

  useEffect(() => {
    if (!tripIdParam) return;

    const onStarted = (t) => {
      if (t.id !== tripIdParam) return;
      setTrip(t);
      setStatus(t.status);
    };
    const onLocation = (payload) => {
      if (payload.tripId !== tripIdParam) return;
      setDriverLocation({ lat: payload.lat, lng: payload.lng, heading: payload.heading, speed: payload.speed });
    };
    const onProgress = (payload) => {
      if (payload.tripId !== tripIdParam) return;
      setProgress(payload);
    };
    const onStatus = (payload) => {
      if (payload.tripId !== tripIdParam) return;
      setStatus(payload.status);
    };

    socket.on("trip:started", onStarted);
    socket.on("driver:location", onLocation);
    socket.on("trip:progress", onProgress);
    socket.on("trip:status", onStatus);

    return () => {
      socket.off("trip:started", onStarted);
      socket.off("driver:location", onLocation);
      socket.off("trip:progress", onProgress);
      socket.off("trip:status", onStatus);
    };
  }, [tripIdParam, socket]);

  useEffect(() => {
    if (following && driverLocation && mapRef.current) {
      mapRef.current.flyTo([driverLocation.lat, driverLocation.lng], 16);
    }
  }, [driverLocation, following]);

  let heading = driverLocation?.heading ?? 0;
  if (!heading && lastLocRef.current && driverLocation) heading = bearingBetween(lastLocRef.current, driverLocation);
  useEffect(() => {
    if (driverLocation) lastLocRef.current = driverLocation;
  }, [driverLocation]);

  if (!tripIdParam) {
    return (
      <div className="home-shell">
        <Link to="/" className="brand-mark" style={{ position: "absolute", top: 20, left: 20 }}>
          <span className="brand-mark__glyph" />
          Trailhead
        </Link>
        <h1 className="home-title">Track a live delivery</h1>
        <p className="home-subtitle">Paste the tracking link or trip ID a driver shared with you.</p>
        <div className="search-bar glass" style={{ width: 340 }}>
          <div className="search-bar__row">
            <input
              className="search-bar__input"
              placeholder="e.g. trip_a1b2c3"
              value={tripIdInput}
              onChange={(e) => setTripIdInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && tripIdInput && navigate(`/track/${tripIdInput.trim()}`)}
            />
          </div>
        </div>
        <button
          className="btn btn-primary"
          style={{ maxWidth: 220 }}
          disabled={!tripIdInput}
          onClick={() => navigate(`/track/${tripIdInput.trim()}`)}
        >
          Track trip
        </button>
      </div>
    );
  }

  const routeCoords = trip?.routeGeometry ? geoJsonToLatLng(trip.routeGeometry) : [];

  return (
    <div className="app-shell">
      <div className="map-layer" data-map-theme={theme}>
        <MapView
          ref={mapRef}
          center={driverLocation ? [driverLocation.lat, driverLocation.lng] : [12.9716, 77.5946]}
          theme={theme}
        >
          {routeCoords.length > 0 && (
            <RoutePolyline coordinates={routeCoords} origin={trip?.origin} destination={trip?.destination} />
          )}
          {driverLocation && <DriverMarker position={driverLocation} heading={heading} label="Driver" />}
        </MapView>
      </div>

      <div className="overlay-top">
        <Link to="/" className="brand-mark glass" style={{ padding: "8px 12px", borderRadius: 12, width: "fit-content" }}>
          <span className="brand-mark__glyph" />
          Trailhead · Tracking {tripIdParam}
        </Link>
      </div>

      <FloatingControls
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        following={following}
        onToggleFollow={() => setFollowing((f) => !f)}
        onRecenter={() => driverLocation && mapRef.current?.flyTo([driverLocation.lat, driverLocation.lng], 16)}
        onFullscreen={() => document.documentElement.requestFullscreen?.()}
        showRouteControls={false}
      />

      <BottomPanel>
        <LiveTracker
          driverLocation={driverLocation}
          destinationLabel={trip?.destination?.address}
          remainingDistanceMeters={progress.remainingDistanceMeters ?? trip?.distanceMeters}
          remainingSeconds={progress.remainingSeconds ?? trip?.durationSeconds}
          status={status}
          connected={connected}
        />
      </BottomPanel>
    </div>
  );
}
