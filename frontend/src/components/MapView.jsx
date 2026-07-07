import { forwardRef, useImperativeHandle, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export const TILE_THEMES = {
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  light: {
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
};

/** Bridges imperative map commands (recenter, fitBounds) to the react-leaflet map instance. */
function MapController({ controllerRef }) {
  const map = useMap();
  useImperativeHandle(controllerRef, () => ({
    flyTo: (latlng, zoom = 16) => map.flyTo(latlng, zoom, { duration: 0.8 }),
    setView: (latlng, zoom = 16) => map.setView(latlng, zoom),
    fitBounds: (bounds, options = {}) => map.fitBounds(bounds, { padding: [64, 64], ...options }),
    getMap: () => map,
  }));
  return null;
}

const MapView = forwardRef(function MapView(
  { center = [12.9716, 77.5946], zoom = 15, theme = "dark", children, onReady },
  ref
) {
  const mapRef = useRef(null);
  const tiles = TILE_THEMES[theme] || TILE_THEMES.dark;

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      zoomControl={false}
      attributionControl={true}
      className="leaflet-container"
      whenReady={() => onReady?.(mapRef.current)}
    >
      <TileLayer url={tiles.url} attribution={tiles.attribution} />
      <MapController controllerRef={ref || mapRef} />
      {children}
    </MapContainer>
  );
});

export default MapView;
