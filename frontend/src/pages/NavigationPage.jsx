import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MapView from "../components/MapView.jsx";
import RoutePolyline from "../components/RoutePolyline.jsx";
import DriverMarker from "../components/DriverMarker.jsx";
import SearchBox from "../components/SearchBox.jsx";
import FloatingControls from "../components/FloatingControls.jsx";
import BottomPanel from "../components/BottomPanel.jsx";
import RouteInfo from "../components/RouteInfo.jsx";
import Navigation from "../components/Navigation.jsx";
import { useLocation as useGeoLocation } from "../hooks/useLocation.js";
import { useNavigation } from "../hooks/useNavigation.js";
import { bearingBetween } from "../utils/format.js";

const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 }; // used only until the first GPS fix arrives

export default function NavigationPage() {
  const { position, error: geoError, permission, refresh } = useGeoLocation({ active: true });
  const [destination, setDestination] = useState(null);
  const [destinationLabel, setDestinationLabel] = useState("");
  const [theme, setTheme] = useState("dark");
  const [following, setFollowing] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);
  const mapRef = useRef(null);
  const lastPositionRef = useRef(null);

  const origin = position ? { lat: position.lat, lng: position.lng } : null;

  const { route, loading, error, remainingDistanceMeters, remainingSeconds, nextStep, roadName, arrived } =
    useNavigation({
      origin,
      destination,
      currentPosition: origin,
      enabled: !!destination,
    });

  // Follow-me: recenter the map every time a new GPS fix arrives, while following is on
  useEffect(() => {
    if (following && position && mapRef.current) {
      mapRef.current.flyTo([position.lat, position.lng], isNavigating ? 17 : 15);
    }
  }, [position, following, isNavigating]);

  // Derive heading from consecutive fixes when the device doesn't report one (e.g. desktop browsers)
  let heading = position?.heading ?? 0;
  if (!heading && lastPositionRef.current && position) {
    heading = bearingBetween(lastPositionRef.current, position);
  }
  useEffect(() => {
    if (position) lastPositionRef.current = position;
  }, [position]);

  const handleSelectDestination = (place) => {
    setDestination({ lat: place.lat, lng: place.lng });
    setDestinationLabel(place.title);
    setFollowing(true);
    if (origin) {
      mapRef.current?.fitBounds([
        [origin.lat, origin.lng],
        [place.lat, place.lng],
      ]);
    }
  };

  const handleFitRoute = () => {
    if (route?.coordinates?.length) {
      mapRef.current?.fitBounds(route.coordinates);
    }
  };

  const handleResetRoute = () => {
    setDestination(null);
    setDestinationLabel("");
    setIsNavigating(false);
  };

  const navigationStatus = !destination ? "idle" : loading ? "routing" : arrived ? "arrived" : isNavigating ? "navigating" : "routing";

  return (
    <div className="app-shell">
      <div className="map-layer" data-map-theme={theme}>
        <MapView ref={mapRef} center={origin ? [origin.lat, origin.lng] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]} theme={theme}>
          {route && (
            <RoutePolyline coordinates={route.coordinates} origin={origin} destination={destination} />
          )}
          {position && <DriverMarker position={position} heading={heading} label="You" />}
        </MapView>
      </div>

      <div className="overlay-top">
        <Link to="/" className="brand-mark glass" style={{ padding: "8px 12px", borderRadius: 12, width: "fit-content" }}>
          <span className="brand-mark__glyph" />
          Trailhead
        </Link>
        <SearchBox onSelect={handleSelectDestination} />
        {isNavigating && <Navigation step={nextStep} roadName={roadName} arrived={arrived} />}
      </div>

      <FloatingControls
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        following={following}
        onToggleFollow={() => setFollowing((f) => !f)}
        onRecenter={() => position && mapRef.current?.flyTo([position.lat, position.lng], 16)}
        onFullscreen={() => document.documentElement.requestFullscreen?.()}
        onFitRoute={handleFitRoute}
        onResetRoute={handleResetRoute}
        showRouteControls={!!route}
      />

      {geoError && permission !== "granted" && (
        <div className="error-state">
          <p>{geoError.message}</p>
          <button className="btn btn-primary" onClick={refresh} style={{ maxWidth: 200 }}>
            Try again
          </button>
        </div>
      )}

      {error && (
        <div style={{ position: "absolute", top: 140, left: 16, right: 16, zIndex: 500 }}>
          <div className="nav-banner glass" style={{ color: "var(--danger)" }}>
            <span>⚠</span>
            <div className="nav-banner__instruction">{error.message}</div>
          </div>
        </div>
      )}

      {destination && (
        <BottomPanel>
          <RouteInfo
            destinationLabel={destinationLabel}
            remainingDistanceMeters={remainingDistanceMeters}
            remainingSeconds={remainingSeconds}
            totalDistanceMeters={route?.distanceMeters}
            currentSpeed={position?.speed}
            navigationStatus={navigationStatus}
          />
          <div className="panel-actions">
            {!isNavigating ? (
              <button className="btn btn-primary" onClick={() => setIsNavigating(true)} disabled={!route}>
                Start navigation
              </button>
            ) : (
              <button className="btn btn-secondary" onClick={() => setIsNavigating(false)}>
                Stop navigation
              </button>
            )}
            <button className="btn btn-danger" onClick={handleResetRoute}>
              Clear
            </button>
          </div>
        </BottomPanel>
      )}
    </div>
  );
}
