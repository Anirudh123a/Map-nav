import { Marker } from "react-leaflet";
import L from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";

function ArrowIcon({ heading = 0 }) {
  return (
    <div className="driver-marker" style={{ transform: `rotate(${heading}deg)` }}>
      <div className="driver-marker__arrow" />
    </div>
  );
}

function buildIcon(heading) {
  return L.divIcon({
    html: renderToStaticMarkup(<ArrowIcon heading={heading} />),
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

/**
 * A marker that rotates to face the direction of travel and glides between
 * GPS fixes instead of snapping, so movement reads as continuous on the map.
 */
export default function DriverMarker({ position, heading = 0, label }) {
  if (!position) return null;
  const icon = buildIcon(heading);
  return (
    <Marker
      position={[position.lat, position.lng]}
      icon={icon}
      zIndexOffset={1000}
      title={label}
    />
  );
}
