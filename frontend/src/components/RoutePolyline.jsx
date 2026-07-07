import { Marker, Polyline } from "react-leaflet";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";

function pinIcon(color) {
  const html = renderToStaticMarkup(
    <svg width="26" height="34" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M13 0C5.8 0 0 5.8 0 13c0 9.3 13 21 13 21s13-11.7 13-21C26 5.8 20.2 0 13 0z"
        fill={color}
      />
      <circle cx="13" cy="13" r="5" fill="#0e1420" />
    </svg>
  );
  return L.divIcon({ html, className: "", iconSize: [26, 34], iconAnchor: [13, 34] });
}

const originIcon = pinIcon("#29d3a2");
const destinationIcon = pinIcon("#ff6a3d");

export default function RoutePolyline({ coordinates, origin, destination, traveled = 0 }) {
  if (!coordinates?.length) return null;

  const traveledPath = coordinates.slice(0, traveled + 1);
  const remainingPath = coordinates.slice(traveled);

  return (
    <>
      {traveledPath.length > 1 && (
        <Polyline positions={traveledPath} pathOptions={{ color: "#616d87", weight: 5, opacity: 0.6 }} />
      )}
      {remainingPath.length > 1 && (
        <Polyline
          positions={remainingPath}
          pathOptions={{ color: "#29d3a2", weight: 6, opacity: 0.95, lineCap: "round" }}
        />
      )}
      {origin && <Marker position={[origin.lat, origin.lng]} icon={originIcon} />}
      {destination && <Marker position={[destination.lat, destination.lng]} icon={destinationIcon} />}
    </>
  );
}
